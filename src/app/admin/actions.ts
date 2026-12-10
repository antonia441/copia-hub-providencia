'use server';

import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/auth';
import { createSupabaseServer } from '@/lib/supabase/server';
import { registrarEventoAdmin } from '@/lib/admin';
import { createSupabaseAdmin } from '@/lib/supabase/admin';
import { validarPerfil } from '@/lib/validacion';
import { convertirLocalAUtc } from '@/lib/tiempo';
import { randomBytes } from 'node:crypto';

export interface EstadoAdmin {
  error?: string;
  ok?: string;
}

export interface EstadoUsuarioAsistido extends EstadoAdmin {
  correo?: string;
  claveTemporal?: string;
  errores?: Record<string, string>;
}

export async function crearUsuarioAsistido(_prev: EstadoUsuarioAsistido, formData: FormData): Promise<EstadoUsuarioAsistido> {
  const { perfil: adminPerfil } = await requireAdmin();
  const crudos = {
    rut: String(formData.get('rut') ?? ''),
    nombre_completo: String(formData.get('nombre_completo') ?? ''),
    correo: String(formData.get('correo') ?? ''),
    comuna: String(formData.get('comuna') ?? ''),
    actividad_providencia: String(formData.get('actividad_providencia') ?? ''),
    celular: String(formData.get('celular') ?? ''),
    ocupacion: String(formData.get('ocupacion') ?? ''),
    genero: String(formData.get('genero') ?? ''),
    edad: String(formData.get('edad') ?? ''),
    como_supo_hub: String(formData.get('como_supo_hub') ?? ''),
    como_supo_otro: String(formData.get('como_supo_otro') ?? ''),
  };
  const { errores, valores } = validarPerfil(crudos);
  if (Object.keys(errores).length) return { errores: errores as Record<string, string> };

  let admin;
  try { admin = createSupabaseAdmin(); }
  catch { return { error: 'Falta configurar SUPABASE_SERVICE_ROLE_KEY en las variables de entorno del servidor.' }; }

  const claveTemporal = randomBytes(18).toString('base64url');
  const { data, error } = await admin.auth.admin.createUser({
    email: valores.correo,
    password: claveTemporal,
    email_confirm: true,
    user_metadata: {
      rut: valores.rut, nombre_completo: valores.nombre_completo, comuna: valores.comuna,
      actividad_providencia: valores.actividad_providencia, celular: valores.celular,
      ocupacion: valores.ocupacion, genero: valores.genero, edad: valores.edad,
      como_supo_hub: valores.como_supo_hub, como_supo_otro: valores.como_supo_otro,
    },
  });
  if (error || !data.user) {
    const msg = (error?.message ?? '').toLowerCase();
    if (msg.includes('already') || msg.includes('duplicate') || msg.includes('unique')) {
      return { error: 'Ya existe una cuenta con ese correo o RUT. Revisa los datos antes de crearla.' };
    }
    return { error: 'No se pudo crear la cuenta. Revisa el correo, el RUT y la configuración de Supabase.' };
  }

  const { error: errorPerfil } = await admin.from('profiles').update({
    creada_por_admin: true, creada_por: adminPerfil.id, debe_cambiar_password: true,
  }).eq('id', data.user.id);
  if (errorPerfil) {
    await admin.auth.admin.deleteUser(data.user.id);
    return { error: 'La cuenta no pudo terminar de configurarse; se revirtió la creación. Revisa las migraciones.' };
  }
  revalidatePath('/admin/usuarios');
  return { ok: 'Cuenta creada. Entrega estos datos a la persona en recepción y pídele cambiar la clave al entrar.', correo: valores.correo, claveTemporal };
}

export async function actualizarRol(
  _prev: EstadoAdmin,
  formData: FormData,
): Promise<EstadoAdmin> {
  const { perfil } = await requireAdmin();
  const id = String(formData.get('id') ?? '');
  const rol = String(formData.get('rol') ?? '');
  if (!['user', 'admin'].includes(rol)) return { error: 'Rol inválido.' };
  if (id === perfil.id) return { error: 'Un administrador no puede cambiar su propio rol.' };

  const supabase = await createSupabaseServer();
  const { error } = await supabase.from('profiles').update({ role: rol }).eq('id', id);
  if (error) return { error: 'No se pudo cambiar el rol. ' + error.message };
  revalidatePath('/admin/usuarios');
  return { ok: rol === 'admin' ? 'Rol de administrador asignado.' : 'Rol de usuario asignado.' };
}

export async function actualizarPermisosUsuario(_prev: EstadoAdmin, formData: FormData): Promise<EstadoAdmin> {
  await requireAdmin();
  const id = String(formData.get('id') ?? '');
  const residente = formData.get('residente') === 'true';
  const spaceId = Number(formData.get('residente_space_id')) || null;
  const desde = String(formData.get('residente_desde') ?? '') || null;
  const hasta = String(formData.get('residente_hasta') ?? '') || null;
  const semanal = String(formData.get('limite_horas_semanal') ?? '').trim();
  const numeroValido = (v: string) => v === '' || (Number.isFinite(Number(v)) && Number(v) >= 0);
  if (residente && (!spaceId || !desde || !hasta || hasta < desde)) {
    return { error: 'Para asignar residencia indica espacio y un período válido.' };
  }
  if (!numeroValido(semanal)) return { error: 'El límite semanal debe ser igual o mayor que cero.' };
  const supabase = await createSupabaseServer();
  const { error } = await supabase.from('profiles').update({
    residente, residente_space_id: residente ? spaceId : null,
    residente_desde: residente ? desde : null, residente_hasta: residente ? hasta : null,
    limite_horas_semanal: semanal === '' ? null : Number(semanal),
  }).eq('id', id);
  if (error) return { error: 'No se pudieron guardar los permisos. ' + error.message };
  revalidatePath('/admin/usuarios');
  revalidatePath('/admin/residencia');
  revalidatePath('/reservas');
  return { ok: 'Permisos y límites actualizados.' };
}

export async function actualizarLimiteGlobalSemanal(_prev: EstadoAdmin, formData: FormData): Promise<EstadoAdmin> {
  await requireAdmin();
  const horas = Number(formData.get('horas'));
  if (!Number.isFinite(horas) || horas < 0 || horas > 168) return { error: 'Ingresa un límite entre 0 y 168 horas.' };
  const supabase = await createSupabaseServer();
  const { error } = await supabase.from('settings').upsert({ clave: 'limite_horas_semanal_global', valor: String(horas) });
  if (error) return { error: 'No se pudo guardar el límite global. Aplica la migración 0008 y vuelve a intentar.' };
  revalidatePath('/admin/residencia');
  revalidatePath('/reservas');
  return { ok: `Límite global actualizado a ${horas} horas semanales.` };
}

export async function marcarAsistenciaEvento(_prev: EstadoAdmin, formData: FormData): Promise<EstadoAdmin> {
  await requireAdmin();
  const id = Number(formData.get('id'));
  const asistio = formData.get('asistio') === 'true';
  const supabase = await createSupabaseServer();
  const { error } = await supabase.from('inscripciones').update({ asistio_at: asistio ? new Date().toISOString() : null }).eq('id', id);
  if (error) return { error: 'No se pudo actualizar la asistencia.' };
  revalidatePath('/admin/eventos');
  return { ok: asistio ? 'Asistencia registrada.' : 'Asistencia quitada.' };
}

export async function cancelarAdmin(_prev: EstadoAdmin, formData: FormData): Promise<EstadoAdmin> {
  const { perfil } = await requireAdmin();
  const id = Number(formData.get('id'));
  const supabase = await createSupabaseServer();

  const { data: r } = await supabase.from('reservations').select('*').eq('id', id).maybeSingle();
  if (!r) return { error: 'No encontramos esa reserva.' };
  if (!['confirmada', 'checkin'].includes(r.estado)) {
    return { error: 'Solo se pueden cancelar reservas confirmadas o en uso.' };
  }
  const { error } = await supabase
    .from('reservations')
    .update({ estado: 'cancelada', cancelada_at: new Date().toISOString() })
    .eq('id', id);
  if (error) return { error: 'No se pudo cancelar. ' + error.message };
  await registrarEventoAdmin(supabase, id, 'cancelada', perfil.nombre_completo, 'Cancelada por la administración; cupo liberado');
  revalidatePath('/admin');
  revalidatePath('/admin/registros');
  return { ok: 'Reserva cancelada y bloque liberado.' };
}

export async function liberarReserva(_prev: EstadoAdmin, formData: FormData): Promise<EstadoAdmin> {
  const { perfil } = await requireAdmin();
  const id = Number(formData.get('id'));
  const supabase = await createSupabaseServer();

  const { data: r } = await supabase.from('reservations').select('*').eq('id', id).maybeSingle();
  if (!r) return { error: 'No encontramos esa reserva.' };
  if (r.estado !== 'confirmada') {
    return { error: 'Solo se puede liberar una reserva confirmada.' };
  }
  const { error } = await supabase
    .from('reservations')
    .update({ estado: 'expirada' })
    .eq('id', id);
  if (error) return { error: 'No se pudo liberar. ' + error.message };
  await registrarEventoAdmin(supabase, id, 'expirada', perfil.nombre_completo, 'Liberada manualmente por la administración; cupo liberado');
  revalidatePath('/admin');
  revalidatePath('/admin/registros');
  return { ok: 'Reserva liberada.' };
}

export async function crearEspacio(_prev: EstadoAdmin, formData: FormData): Promise<EstadoAdmin> {
  await requireAdmin();
  const datos = leerEspacio(formData);
  const valores = datos.valores;
  if (!valores) return { error: datos.error ?? 'Datos inválidos.' };
  const supabase = await createSupabaseServer();
  const { error } = await supabase.from('spaces').insert(valores);
  if (error) return { error: 'No se pudo crear el espacio. ' + error.message };
  revalidatePath('/admin/espacios');
  return { ok: 'Espacio creado.' };
}

export async function actualizarEspacio(_prev: EstadoAdmin, formData: FormData): Promise<EstadoAdmin> {
  await requireAdmin();
  const id = Number(formData.get('id'));
  if (!id) return { error: 'Espacio inválido.' };
  const datos = leerEspacio(formData);
  const valores = datos.valores;
  if (!valores) return { error: datos.error ?? 'Datos inválidos.' };
  const supabase = await createSupabaseServer();
  const { error } = await supabase.from('spaces').update(valores).eq('id', id);
  if (error) return { error: 'No se pudo actualizar. ' + error.message };
  revalidatePath('/admin/espacios');
  return { ok: 'Espacio actualizado.' };
}

export async function alternarActivo(_prev: EstadoAdmin, formData: FormData): Promise<EstadoAdmin> {
  await requireAdmin();
  const id = Number(formData.get('id'));
  const activo = formData.get('activo') === 'true';
  if (!id) return { error: 'Espacio inválido.' };
  const supabase = await createSupabaseServer();
  const { error } = await supabase.from('spaces').update({ activo }).eq('id', id);
  if (error) return { error: 'No se pudo cambiar el estado.' };
  revalidatePath('/admin/espacios');
  return { ok: activo ? 'Espacio activado.' : 'Espacio desactivado.' };
}

export async function subirImagen(formData: FormData): Promise<{ url?: string; error?: string }> {
  await requireAdmin();
  const archivo = formData.get('imagen');
  if (!(archivo instanceof File) || archivo.size === 0) {
    return { error: 'Selecciona una imagen.' };
  }
  if (archivo.size > 5 * 1024 * 1024) return { error: 'La imagen no puede pesar más de 5 MB.' };
  const ext = archivo.name.split('.').pop()?.toLowerCase() ?? 'jpg';
  if (!['png', 'jpg', 'jpeg', 'webp'].includes(ext)) {
    return { error: 'Formato no soportado. Usa PNG, JPG o WEBP.' };
  }
  const ruta = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
  const supabase = await createSupabaseServer();
  const { error } = await supabase.storage
    .from('espacios')
    .upload(ruta, archivo, { contentType: archivo.type || `image/${ext}`, upsert: false });
  if (error) {
    return {
      error:
        'No se pudo subir la imagen. Verifica que exista el bucket público "espacios" (ver README). ' +
        error.message,
    };
  }
  const { data } = supabase.storage.from('espacios').getPublicUrl(ruta);
  return { url: data.publicUrl };
}

function leerEspacio(formData: FormData):
  | { valores: { nombre: string; tipo: string; piso: string | null; capacidad: number; max_bloques: number; requiere_archivo: boolean; imagen_url: string | null }; error?: undefined }
  | { error: string; valores?: undefined } {
  const nombre = String(formData.get('nombre') ?? '').trim();
  const tipo = String(formData.get('tipo') ?? '');
  const piso = String(formData.get('piso') ?? '').trim() || null;
  const capacidad = Number(formData.get('capacidad'));
  const max_bloques = Number(formData.get('max_bloques'));
  const imagen_url = String(formData.get('imagen_url') ?? '').trim() || null;

  if (nombre.length < 3) return { error: 'El nombre es obligatorio.' };
  if (!['cowork', 'sala', 'otro'].includes(tipo)) return { error: 'Tipo de espacio inválido.' };
  if (!Number.isInteger(capacidad) || capacidad <= 0) return { error: 'Capacidad inválida.' };
  if (!Number.isInteger(max_bloques) || max_bloques < 1 || max_bloques > 24) {
    return { error: 'Máximo de horas debe ser entre 1 y 24.' };
  }
  const requiere_archivo = formData.get('requiere_archivo') === 'true';
  return { valores: { nombre, tipo, piso, capacidad, max_bloques, requiere_archivo, imagen_url } };
}

export async function revisarReserva(_prev: EstadoAdmin, formData: FormData): Promise<EstadoAdmin> {
  await requireAdmin();
  const id = Number(formData.get('id'));
  const decision = formData.get('decision');
  if (!Number.isSafeInteger(id) || id < 1 || (decision !== 'aprobar' && decision !== 'rechazar')) {
    return { error: 'La solicitud o la decisión no es válida.' };
  }

  const aprobar = decision === 'aprobar';
  const tiempo = formData.get('minutos');
  const minutos = aprobar && tiempo !== null ? Number(tiempo) : null;
  if (minutos !== null && (!Number.isInteger(minutos) || minutos < 1 || minutos > 10080)) {
    return { error: 'Ingresa un tiempo estimado en minutos, entre 1 y 10.080.' };
  }

  const supabase = await createSupabaseServer();
  const retiroInicio = String(formData.get('retiro_inicio') ?? '').trim();
  const retiroFin = String(formData.get('retiro_fin') ?? '').trim();
  const convertirFechaHora = (valor: string): string | null => {
    const coincidencia = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(valor);
    if (!coincidencia) return null;
    const [, anio, mes, dia, hora, minuto] = coincidencia.map(Number);
    return convertirLocalAUtc(
      new Date(anio, mes - 1, dia, hora, minuto, 0, 0),
    ).toISOString();
  };
  const retiroInicioIso = aprobar && retiroInicio
    ? convertirFechaHora(retiroInicio)
    : null;
  const retiroFinIso = aprobar && retiroFin
    ? convertirFechaHora(retiroFin)
    : null;
  if (aprobar && retiroInicio && (!retiroInicioIso || !retiroFinIso || retiroFinIso <= retiroInicioIso)) {
    return { error: 'El horario de retiro debe tener un término posterior al inicio.' };
  }
  const { error } = await supabase.rpc('resolver_reserva', {
    p_id: id, p_aprobar: aprobar, p_minutos: minutos,
    p_motivo: String(formData.get('motivo') ?? '').trim().slice(0, 500),
    p_retiro_inicio: retiroInicioIso,
    p_retiro_fin: retiroFinIso,
  });
  if (error) {
    if (error.message.includes('LIMITE_SEMANAL')) {
      return { error: error.message.replace('LIMITE_SEMANAL: ', '') + '. La solicitud sigue pendiente.' };
    }
    return { error: error.code === 'P0001' ? error.message : 'No se pudo resolver la solicitud.' };
  }

  revalidatePath('/admin/registros');
  revalidatePath('/admin/registros/' + id);
  revalidatePath('/reservas');
  revalidatePath('/mis-reservas');
  revalidatePath('/');
  return { ok: aprobar ? 'Reserva aprobada.' : 'Solicitud rechazada. El bloque quedó libre.' };
}
