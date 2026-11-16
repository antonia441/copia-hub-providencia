'use server';

import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/auth';
import { createSupabaseServer } from '@/lib/supabase/server';
import { registrarEventoAdmin } from '@/lib/admin';

export interface EstadoAdmin {
  error?: string;
  ok?: string;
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
  | { valores: { nombre: string; tipo: string; piso: string | null; capacidad: number; max_bloques: number; imagen_url: string | null }; error?: undefined }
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
  return { valores: { nombre, tipo, piso, capacidad, max_bloques, imagen_url } };
}
