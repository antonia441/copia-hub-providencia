import type { createSupabaseServer } from '@/lib/supabase/server';
import { convertirLocalAUtc } from '@/lib/tiempo';
import { limitesRangoEdad, type FiltrosRegistros } from './filtros-admin';

type Supabase = Awaited<ReturnType<typeof createSupabaseServer>>;

/** Consulta de registros con filtros (visible solo para admin por RLS). */
export async function consultarReservas(
  supabase: Supabase,
  filtros: FiltrosRegistros,
  limite = 200,
) {
  let query = supabase
    .from('reservations')
    .select('*, spaces(nombre, piso, tipo)')
    .order('inicio', { ascending: false })
    .limit(limite);

  if (filtros.estado) query = query.eq('estado', filtros.estado);
  if (filtros.spaceId) query = query.eq('space_id', filtros.spaceId);
  if (filtros.comuna) query = query.eq('comuna', filtros.comuna);
  if (filtros.actividad) query = query.eq('actividad_providencia', filtros.actividad);
  if (filtros.ocupacion) query = query.eq('ocupacion', filtros.ocupacion);
  if (filtros.genero) query = query.eq('genero', filtros.genero);
  if (filtros.rangoEdad) {
    const rango = limitesRangoEdad(filtros.rangoEdad);
    if (rango) {
      query = query.gte('edad', rango[0]).lte('edad', rango[1]);
    }
  }
  if (filtros.comoSupo) query = query.eq('como_supo_hub', filtros.comoSupo);

  if (filtros.desde) {
    const [y, m, d] = filtros.desde.split('-').map(Number);
    query = query.gte(
      'inicio',
      convertirLocalAUtc(new Date(y, m - 1, d, 0, 0, 0, 0)).toISOString(),
    );
  }
  if (filtros.hasta) {
    const [y, m, d] = filtros.hasta.split('-').map(Number);
    query = query.lt(
      'inicio',
      convertirLocalAUtc(new Date(y, m - 1, d + 1, 0, 0, 0, 0)).toISOString(),
    );
  }

  if (filtros.q) {
    const limpio = filtros.q.replace(/[,%]/g, ' ').trim();
    if (limpio) {
      query = query.or(`rut.ilike.%${limpio}%,nombre_completo.ilike.%${limpio}%`);
    }
  }

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return data ?? [];
}

/** Opciones distintas de comunas presentes en las reservas (para el filtro). */
export async function comunasEnReservas(supabase: Supabase): Promise<string[]> {
  const { data } = await supabase.from('reservations').select('comuna');
  const filas = (data ?? []) as { comuna: string | null }[];
  return [...new Set(filas.map((r) => r.comuna).filter((comuna): comuna is string => !!comuna))].sort();
}
