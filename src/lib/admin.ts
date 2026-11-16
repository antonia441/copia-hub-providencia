import type { createSupabaseServer } from '@/lib/supabase/server';

type Supabase = Awaited<ReturnType<typeof createSupabaseServer>>;

/** Inserta un evento en la bitácora desde una acción de administración. */
export async function registrarEventoAdmin(
  supabase: Supabase,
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
    /* best-effort */
  }
}
