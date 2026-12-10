'use server';

import { revalidatePath } from 'next/cache';
import { requireUser } from '@/lib/auth';
import { createSupabaseServer } from '@/lib/supabase/server';
import { convertirLocalAUtc } from '@/lib/tiempo';

export interface EstadoSolicitudEvento {
  error?: string;
  ok?: string;
}

function localAIso(fecha: string, hora: string): string | null {
  const fechaCoincidencia = /^(\d{4})-(\d{2})-(\d{2})$/.exec(fecha);
  const horaCoincidencia = /^(\d{2}):(\d{2})$/.exec(hora);
  if (!fechaCoincidencia || !horaCoincidencia) return null;
  const [, anio, mes, dia] = fechaCoincidencia.map(Number);
  const [, horaNumero, minuto] = horaCoincidencia.map(Number);
  return convertirLocalAUtc(
    new Date(anio, mes - 1, dia, horaNumero, minuto, 0, 0),
  ).toISOString();
}

export async function solicitarEvento(
  _prev: EstadoSolicitudEvento,
  formData: FormData,
): Promise<EstadoSolicitudEvento> {
  const { perfil } = await requireUser();
  const espacioId = Number(formData.get('space_id'));
  const titulo = String(formData.get('titulo') ?? '').trim();
  const descripcion = String(formData.get('descripcion') ?? '').trim();
  const asistentes = Number(formData.get('asistentes'));
  const fechaInicio = String(formData.get('fecha_inicio') ?? '');
  const horaInicio = String(formData.get('hora_inicio') ?? '');
  const horaFin = String(formData.get('hora_fin') ?? '');
  const inicio = localAIso(fechaInicio, horaInicio);
  const fin = localAIso(fechaInicio, horaFin);

  if (!espacioId || titulo.length < 3 || descripcion.length < 10) {
    return { error: 'Completa el título y la descripción del evento.' };
  }
  if (!Number.isInteger(asistentes) || asistentes < 1) {
    return { error: 'Indica cuántas personas asistirán.' };
  }
  if (!inicio || !fin || new Date(fin) <= new Date(inicio)) {
    return { error: 'Indica un horario válido de inicio y término.' };
  }
  if (new Date(inicio) <= new Date()) {
    return { error: 'El evento debe comenzar en una fecha futura.' };
  }

  const supabase = await createSupabaseServer();
  const { data: espacio } = await supabase
    .from('spaces')
    .select('id,nombre')
    .eq('id', espacioId)
    .eq('activo', true)
    .maybeSingle();

  if (!espacio || !/charla|actividad/i.test(espacio.nombre)) {
    return { error: 'El espacio seleccionado no admite solicitudes de eventos.' };
  }

  const { error } = await supabase.from('eventos').insert({
    titulo,
    descripcion,
    inicio,
    fin,
    cupo: asistentes,
    asistentes: `${asistentes} invitados`,
    space_id: espacioId,
    solicitado_por: perfil.id,
    estado: 'pendiente',
    activo: false,
  });

  if (error) {
    return { error: 'No se pudo enviar la solicitud. Inténtalo nuevamente.' };
  }

  revalidatePath('/admin/eventos');
  return { ok: 'Solicitud enviada. El Hub te informará cuando sea revisada.' };
}
