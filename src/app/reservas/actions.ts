'use server';

import { randomUUID } from 'node:crypto';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { requireUser } from '@/lib/auth';
import { checkinTimeoutSegundos } from '@/lib/settings';
import { createSupabaseServer } from '@/lib/supabase/server';
import { validarHorarioReserva } from '@/lib/horario-servidor';
import { snapshotDelPerfil, versionLegalActual } from '@/lib/reservas';

export interface EstadoAccion {
  error?: string;
  ok?: boolean;
}

function mensajeErrorPostgres(msg: string): string {
  const m = msg.toLowerCase();
  if (m.includes('reservas_sin_solape_excl') || m.includes('exclusion')) {
    return 'Ese bloque acaba de ser reservado por otra persona. Elige otro horario.';
  }
  if (m.includes('reservado para un evento') || m.includes('espacio está reservado')) {
    return 'Ese bloque está reservado para un evento. Elige otro horario.';
  }
  if (m.includes('horario') || m.includes('viernes') || m.includes('medianoche')
    || m.includes('apertura') || m.includes('cierre') || m.includes('lunes')) {
    return msg;
  }
  if (m.includes('archivo_requerido')) return 'Adjunta un archivo válido para enviar la solicitud.';
  if (m.includes('aceptaciones_obligatorias')) {
    return 'Debes aceptar las tres declaraciones legales para reservar.';
  }
  if (m.includes('limite_semanal')) return 'Alcanzaste el límite semanal de horas asignado a tu cuenta.';
  if (m.includes('limite_mensual')) return 'Alcanzaste el límite mensual de horas asignado a tu cuenta.';
  if (m.includes('cowork_sin_puestos')) {
    return 'No hay puestos disponibles para ese horario. Elige otro bloque.';
  }
  if (m.includes('ya_tiene_puesto')) {
    return 'Ya tienes un puesto reservado en ese horario.';
  }
  if (m.includes('unique') || m.includes('duplicate')) {
    return 'Los datos ya están registrados con otra cuenta.';
  }
  return 'No se pudo completar la operación. Inténtalo nuevamente.';
}

/** Inserta la bitácora; no debe romper la transacción principal si falla. */
async function registrarEvento(
  supabase: Awaited<ReturnType<typeof createSupabaseServer>>,
  reservaId: number,
  evento: string,
  actor: string,
  detalle?: string,
) {
  try {
    await supabase.from('reservation_events').insert({
      reservation_id: reservaId,
      evento,
      actor,
      detalle: detalle ?? null,
    });
  } catch {
    /* la bitácora es best-effort desde el punto de vista de la acción */
  }
}

export async function crearReserva(
  _prev: EstadoAccion,
  formData: FormData,
): Promise<EstadoAccion> {
  const { perfil } = await requireUser();
  const supabase = await createSupabaseServer();

  const spaceId = Number(formData.get('space_id'));
  const fecha = String(formData.get('fecha') ?? '');
  const inicioIso = String(formData.get('inicio') ?? '');
  const finIso = String(formData.get('fin') ?? '');
  const aceptaDatos = formData.get('acepta_datos') === 'true';
  const aceptaImagen = formData.get('acepta_imagen') === 'true';
  const aceptaResponsabilidad = formData.get('acepta_responsabilidad') === 'true';
  const esResidencia = formData.get('residencia') === 'true';

  if (!spaceId || !fecha || !inicioIso || !finIso) {
    return { error: 'Selecciona el espacio, la fecha y un bloque horario.' };
  }

  // Las tres declaraciones son obligatorias (también lo exige la BD).
  if (!aceptaDatos || !aceptaImagen || !aceptaResponsabilidad) {
    return { error: 'Debes aceptar las tres declaraciones legales para reservar.' };
  }

  const { error: errorHorario } = esResidencia ? { error: null } : validarHorarioReserva({
    fecha,
    inicioIso,
    finIso,
  });
  if (errorHorario) return { error: errorHorario };

  const { data: espacio, error: errorEspacio } = await supabase
    .from('spaces')
    .select('*')
    .eq('id', spaceId)
    .eq('activo', true)
    .maybeSingle();
  if (errorEspacio || !espacio) {
    return { error: 'El espacio seleccionado no está disponible.' };
  }

  const { data: solapes } = await supabase
    .from('reservations')
    .select('id')
    .eq('space_id', spaceId)
    .in('estado', ['pendiente', 'pendiente_aprobacion', 'confirmada', 'checkin', 'en_uso'])
    .lt('inicio', finIso)
    .gt('fin', inicioIso)
    .limit(1);
  if (solapes && solapes.length > 0) {
    return { error: 'Ese bloque ya está ocupado. Elige otro horario.' };
  }
  const { data: eventosSolapados } = await supabase.from('eventos').select('id').eq('space_id', spaceId)
    .eq('estado', 'aprobado').eq('activo', true).lt('inicio', finIso).gt('fin', inicioIso).limit(1);
  if (eventosSolapados?.length) return { error: 'Ese bloque está reservado para un evento. Elige otro horario.' };

  const { data: legales } = await supabase
    .from('legal_texts')
    .select('clave, version, texto')
    .eq('vigente', true);
  const legalVersion = versionLegalActual((legales ?? []) as { clave: string; version: string; texto: string }[]);

  let archivo: { archivo_ruta: string; archivo_nombre: string } | undefined;
  if (espacio.requiere_archivo) {
    const archivoSubido = formData.get('archivo');
    if (!(archivoSubido instanceof File) || archivoSubido.size === 0 || !archivoSubido.name.trim()) {
      return { error: 'Adjunta el archivo que necesita revisar el Hub.' };
    }
    if (archivoSubido.size > 4 * 1024 * 1024) return { error: 'El archivo puede pesar hasta 4 MB.' };

    const ruta = `${perfil.id}/${randomUUID()}`;
    const { error: errorCarga } = await supabase.storage.from('archivos-reservas')
      .upload(ruta, archivoSubido, { contentType: 'application/octet-stream' });
    if (errorCarga) return { error: 'No se pudo subir el archivo. Vuelve a intentarlo.' };
    archivo = { archivo_ruta: ruta, archivo_nombre: archivoSubido.name.trim().slice(0, 255) };
  }

  const ahora = new Date().toISOString();
  const estadoInicial = espacio.requiere_archivo || espacio.requiere_aprobacion
    ? 'pendiente_aprobacion'
    : esResidencia
      ? 'checkin'
      : 'confirmada';
  const { data: creada, error } = await supabase
    .from('reservations')
    .insert({
      user_id: perfil.id,
      space_id: spaceId,
      inicio: inicioIso,
      fin: finIso,
      estado: estadoInicial,
      checkin_at: esResidencia ? ahora : null,
      ...archivo,
      snapshot: snapshotDelPerfil(perfil),
      rut: perfil.rut,
      nombre_completo: perfil.nombre_completo,
      correo: perfil.correo,
      comuna: perfil.comuna,
      actividad_providencia: perfil.actividad_providencia,
      celular: perfil.celular,
      ocupacion: perfil.ocupacion,
      genero: perfil.genero,
      edad: Number(perfil.edad) || null,
      como_supo_hub: perfil.como_supo_hub ?? null,
      como_supo_otro: perfil.como_supo_hub === 'otro' ? perfil.como_supo_otro : null,
      acepta_datos: true,
      acepta_imagen: true,
      acepta_responsabilidad: true,
      aceptado_at: ahora,
      legal_version: legalVersion,
    })
    .select('id')
    .single();

  if (error || !creada) {
    if (archivo) await supabase.storage.from('archivos-reservas').remove([archivo.archivo_ruta]);
    return { error: mensajeErrorPostgres(error?.message ?? '') };
  }

  await registrarEvento(
    supabase,
    creada.id,
    'creada',
    perfil.nombre_completo,
    `Reserva creada por ${perfil.nombre_completo} (RUT ${perfil.rut})`,
  );

  revalidatePath('/mis-reservas');
  redirect('/mis-reservas');
}

export async function hacerCheckin(_prev: EstadoAccion, formData: FormData): Promise<EstadoAccion> {
  const { perfil } = await requireUser();
  const supabase = await createSupabaseServer();
  const id = Number(formData.get('id'));

  const { data: r } = await supabase
    .from('reservations')
    .select('*')
    .eq('id', id)
    .maybeSingle();
  if (!r) return { error: 'No encontramos esa reserva.' };

  const apertura = new Date(r.inicio).getTime() - 15 * 60 * 1000;
  const timeout = await checkinTimeoutSegundos() * 1000;
  const plazo = new Date(r.inicio).getTime() + timeout;
  if (Date.now() < apertura) {
    return { error: 'El check-in se habilita 15 minutos antes de la hora reservada.' };
  }
  if (Date.now() > plazo) {
    await supabase.rpc('marcar_expiradas', { timeout_segundos: Math.round(timeout / 1000) });
    return { error: 'La reserva expiró por falta de check-in y el cupo quedó libre.' };
  }
  if (r.estado !== 'confirmada') {
    return { error: 'Esta reserva ya no está en estado confirmada.' };
  }

  const { error } = await supabase
    .from('reservations')
    .update({ estado: 'checkin', checkin_at: new Date().toISOString() })
    .eq('id', id)
    .eq('estado', 'confirmada');
  if (error) return { error: mensajeErrorPostgres(error.message) };

  await registrarEvento(supabase, id, 'checkin', perfil.nombre_completo, 'Llegada registrada');
  revalidatePath('/mis-reservas');
  return { ok: true };
}

export async function hacerCheckout(_prev: EstadoAccion, formData: FormData): Promise<EstadoAccion> {
  const { perfil } = await requireUser();
  const supabase = await createSupabaseServer();
  const id = Number(formData.get('id'));

  const { data: r } = await supabase
    .from('reservations')
    .select('*')
    .eq('id', id)
    .maybeSingle();
  if (!r) return { error: 'No encontramos esa reserva.' };
  if (r.estado !== 'checkin') return { error: 'La reserva no está en uso.' };

  const { error } = await supabase
    .from('reservations')
    .update({ estado: 'finalizada', checkout_at: new Date().toISOString() })
    .eq('id', id)
    .eq('estado', 'checkin');
  if (error) return { error: mensajeErrorPostgres(error.message) };

  await registrarEvento(supabase, id, 'finalizada', perfil.nombre_completo, 'Salida registrada y espacio liberado');
  revalidatePath('/mis-reservas');
  return { ok: true };
}

export async function cancelarReserva(_prev: EstadoAccion, formData: FormData): Promise<EstadoAccion> {
  const { perfil } = await requireUser();
  const supabase = await createSupabaseServer();
  const id = Number(formData.get('id'));

  const { data: r } = await supabase
    .from('reservations')
    .select('*')
    .eq('id', id)
    .maybeSingle();
  if (!r) return { error: 'No encontramos esa reserva.' };
  if (!['confirmada', 'checkin'].includes(r.estado)) {
    return { error: 'Solo se pueden cancelar reservas confirmadas o en uso.' };
  }

  const { error } = await supabase
    .from('reservations')
    .update({ estado: 'cancelada', cancelada_at: new Date().toISOString() })
    .eq('id', id);
  if (error) return { error: mensajeErrorPostgres(error.message) };

  await registrarEvento(
    supabase,
    id,
    'cancelada',
    perfil.nombre_completo,
    'Cancelada por el usuario; cupo liberado',
  );
  revalidatePath('/mis-reservas');
  return { ok: true };
}
