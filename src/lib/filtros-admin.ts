export interface FiltrosRegistros {
  q: string;
  estado: string;
  spaceId: number | null;
  comuna: string;
  actividad: string;
  ocupacion: string;
  genero: string;
  desde: string | null;
  hasta: string | null;
}

const CLAVES_VALIDAS = [
  'q',
  'estado',
  'space_id',
  'comuna',
  'actividad',
  'ocupacion',
  'genero',
  'desde',
  'hasta',
] as const;

export function leerFiltros(busqueda: URLSearchParams): FiltrosRegistros {
  const espacio = Number(busqueda.get('space_id'));
  return {
    q: busqueda.get('q')?.trim().slice(0, 80) ?? '',
    estado: busqueda.get('estado') ?? '',
    spaceId: Number.isInteger(espacio) && espacio > 0 ? espacio : null,
    comuna: busqueda.get('comuna') ?? '',
    actividad: busqueda.get('actividad') ?? '',
    ocupacion: busqueda.get('ocupacion') ?? '',
    genero: busqueda.get('genero') ?? '',
    desde: /^\d{4}-\d{2}-\d{2}$/.test(busqueda.get('desde') ?? '')
      ? (busqueda.get('desde') as string)
      : null,
    hasta: /^\d{4}-\d{2}-\d{2}$/.test(busqueda.get('hasta') ?? '')
      ? (busqueda.get('hasta') as string)
      : null,
  };
}

/** Reconstruye la querystring conservando los filtros actuales. */
export function queryStringFiltros(filtros: FiltrosRegistros): string {
  const p = new URLSearchParams();
  if (filtros.q) p.set('q', filtros.q);
  if (filtros.estado) p.set('estado', filtros.estado);
  if (filtros.spaceId) p.set('space_id', String(filtros.spaceId));
  if (filtros.comuna) p.set('comuna', filtros.comuna);
  if (filtros.actividad) p.set('actividad', filtros.actividad);
  if (filtros.ocupacion) p.set('ocupacion', filtros.ocupacion);
  if (filtros.genero) p.set('genero', filtros.genero);
  if (filtros.desde) p.set('desde', filtros.desde);
  if (filtros.hasta) p.set('hasta', filtros.hasta);
  return p.toString();
}

export const CAMPOS_FILTRO = CLAVES_VALIDAS;
