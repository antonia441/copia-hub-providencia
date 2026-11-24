'use server';

import { revalidatePath } from 'next/cache';
import { requireUser } from '@/lib/auth';
import { createSupabaseServer } from '@/lib/supabase/server';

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
