'use server';

import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/auth';
import { createSupabaseServer } from '@/lib/supabase/server';
import { convertirLocalAUtc } from '@/lib/tiempo';

export interface EstadoEventoAdmin {
  error?: string;
  ok?: string;
}

export async function revisarSolicitudEvento(
  _prev: EstadoEventoAdmin,
  formData: FormData,
): Promise<EstadoEventoAdmin> {
  await requireAdmin();
  const id = Number(formData.get('id'));
  const decision = formData.get('decision');
  if (!Number.isSafeInteger(id) || id < 1 ||
    (decision !== 'aprobar' && decision !== 'rechazar')) {
    return { error: 'La solicitud o la decisión no es válida.' };
  }

  const supabase = await createSupabaseServer();
  const { error } = await supabase.rpc('revisar_solicitud_evento', {
    p_evento_id: id,
    p_aprobar: decision === 'aprobar',
  });
  if (error) {
    return { error: error.message.includes('ocupado')
      ? 'El espacio ya está ocupado en ese horario.'
      : 'No se pudo revisar la solicitud.' };
  }

  revalidatePath('/admin/eventos');
  revalidatePath('/eventos');
  return { ok: decision === 'aprobar' ? 'Solicitud aprobada.' : 'Solicitud rechazada.' };
}

/** Convierte "YYYY-MM-DDTHH:mm" (hora de Chile) a ISO UTC. */
function localAIso(valor: string): string | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(valor);
  if (!m) return null;
  const [, y, mo, d, h, mi] = m.map(Number);
  return convertirLocalAUtc(new Date(y, mo - 1, d, h, mi, 0, 0)).toISOString();
}

export async function crearEvento(_prev: EstadoEventoAdmin, formData: FormData): Promise<EstadoEventoAdmin> {
  await requireAdmin();
  const titulo = String(formData.get('titulo') ?? '').trim();
  const descripcion = String(formData.get('descripcion') ?? '').trim() || null;
  const spaceId = Number(formData.get('space_id')) || null;
  const cupo = Number(formData.get('cupo'));
  const inicio = localAIso(String(formData.get('inicio') ?? ''));
  const fin = localAIso(String(formData.get('fin') ?? ''));

  if (titulo.length < 3) return { error: 'El título es obligatorio.' };
  if (!Number.isInteger(cupo) || cupo < 1) return { error: 'El cupo debe ser un número mayor que 0.' };
  if (!inicio || !fin) return { error: 'Indica fecha y hora de inicio y término.' };
  if (new Date(fin) <= new Date(inicio)) return { error: 'La hora de término debe ser posterior al inicio.' };
  if (new Date(inicio) <= new Date()) return { error: 'El evento debe comenzar en una fecha futura.' };

  const supabase = await createSupabaseServer();
  const { error } = await supabase
    .from('eventos')
    .insert({ titulo, descripcion, space_id: spaceId, inicio, fin, cupo, activo: true });
  if (error) return { error: 'No se pudo crear el evento. ' + error.message };

  revalidatePath('/admin/eventos');
  revalidatePath('/eventos');
  return { ok: 'Evento creado y publicado.' };
}

export async function actualizarEventoAdmin(_prev: EstadoEventoAdmin, formData: FormData): Promise<EstadoEventoAdmin> {
  await requireAdmin();
  const id = Number(formData.get('id'));
  const titulo = String(formData.get('titulo') ?? '').trim();
  const descripcion = String(formData.get('descripcion') ?? '').trim() || null;
  const spaceId = Number(formData.get('space_id')) || null;
  const cupo = Number(formData.get('cupo'));
  const inicio = localAIso(String(formData.get('inicio') ?? ''));
  const fin = localAIso(String(formData.get('fin') ?? ''));
  if (!id || titulo.length < 3 || !Number.isInteger(cupo) || cupo < 1 || !inicio || !fin || new Date(fin) <= new Date(inicio)) {
    return { error: 'Revisa el título, cupo y horario del evento.' };
  }
  const supabase = await createSupabaseServer();
  const { error } = await supabase.from('eventos').update({ titulo, descripcion, space_id: spaceId, cupo, inicio, fin }).eq('id', id);
  if (error) return { error: error.message.includes('ocupado') ? 'El espacio está ocupado en el horario elegido.' : 'No se pudo actualizar el evento: ' + error.message };
  revalidatePath('/admin/eventos');
  revalidatePath('/eventos');
  return { ok: 'Evento actualizado.' };
}

export async function alternarEvento(_prev: EstadoEventoAdmin, formData: FormData): Promise<EstadoEventoAdmin> {
  await requireAdmin();
  const id = Number(formData.get('id'));
  const activo = formData.get('activo') === 'true';
  const supabase = await createSupabaseServer();
  const { error } = await supabase.from('eventos').update({ activo }).eq('id', id);
  if (error) return { error: 'No se pudo cambiar el estado del evento: ' + error.message };

  revalidatePath('/admin/eventos');
  revalidatePath('/eventos');
  return { ok: activo ? 'Evento publicado.' : 'Evento ocultado.' };
}
