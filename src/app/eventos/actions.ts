'use server';

import { revalidatePath } from 'next/cache';
import { requireUser } from '@/lib/auth';
import { createSupabaseServer } from '@/lib/supabase/server';
import { convertirLocalAUtc } from '@/lib/tiempo';

export interface EstadoEvento {
  error?: string;
  ok?: string;
}

function mensaje(msg: string): string {
  if (msg.includes('cupos')) return 'Este evento ya no tiene cupos disponibles.';
  if (msg.includes('comenzó')) return 'Este evento ya comenzó.';
  if (msg.includes('no está disponible')) return 'Este evento no está disponible.';
  if (msg.includes('duplicate') || msg.includes('unique')) return 'Ya estás inscrito en este evento.';
  return 'No se pudo completar la operación. Inténtalo nuevamente.';
}

export async function inscribirse(_prev: EstadoEvento, formData: FormData): Promise<EstadoEvento> {
  const { perfil } = await requireUser();
  const eventoId = Number(formData.get('evento_id'));
  if (!eventoId) return { error: 'Evento inválido.' };

  const supabase = await createSupabaseServer();
  const { error } = await supabase
    .from('inscripciones')
    .insert({ evento_id: eventoId, user_id: perfil.id });
  if (error) return { error: mensaje(error.message) };

  revalidatePath('/eventos');
  return { ok: '¡Inscripción confirmada!' };
}

export async function desinscribirse(_prev: EstadoEvento, formData: FormData): Promise<EstadoEvento> {
  const { perfil } = await requireUser();
  const eventoId = Number(formData.get('evento_id'));
  const supabase = await createSupabaseServer();
  const { error } = await supabase
    .from('inscripciones')
    .delete()
    .eq('evento_id', eventoId)
    .eq('user_id', perfil.id);
  if (error) return { error: 'No se pudo cancelar la inscripción.' };

  revalidatePath('/eventos');
  return { ok: 'Inscripción cancelada.' };
}

export async function solicitarEvento(_prev: EstadoEvento, formData: FormData): Promise<EstadoEvento> {
  const { perfil } = await requireUser();
  const titulo = String(formData.get('titulo') ?? '').trim();
  const descripcion = String(formData.get('descripcion') ?? '').trim() || null;
  const asistentes = String(formData.get('asistentes') ?? '').trim();
  const spaceId = Number(formData.get('space_id')) || null;
  const cupo = Number(formData.get('cupo'));
  const fechaIso = (v: string) => {
    const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(v);
    return m ? convertirLocalAUtc(new Date(Number(m[1]), Number(m[2])-1, Number(m[3]), Number(m[4]), Number(m[5]))).toISOString() : null;
  };
  const inicio = fechaIso(String(formData.get('inicio') ?? ''));
  const fin = fechaIso(String(formData.get('fin') ?? ''));
  if (titulo.length < 3 || !asistentes || !Number.isInteger(cupo) || cupo < 1 || !inicio || !fin || new Date(fin) <= new Date(inicio)) {
    return { error: 'Completa título, asistentes, cupo y un período válido.' };
  }
  if (new Date(inicio).getTime() <= Date.now()) return { error: 'La actividad debe comenzar en una fecha futura.' };
  const supabase = await createSupabaseServer();
  if (spaceId) {
    const { data: espacio } = await supabase.from('spaces').select('id').eq('id', spaceId).eq('activo', true).maybeSingle();
    if (!espacio) return { error: 'El espacio solicitado no está disponible.' };
  }
  const { error } = await supabase.from('eventos').insert({ titulo, descripcion, asistentes, space_id: spaceId, cupo, inicio, fin, estado: 'pendiente', solicitado_por: perfil.id, activo: false });
  if (error) return { error: 'No se pudo enviar la solicitud.' };
  revalidatePath('/eventos');
  revalidatePath('/admin/eventos');
  return { ok: 'Solicitud enviada. El espacio se bloqueará solo si administración la aprueba.' };
}
