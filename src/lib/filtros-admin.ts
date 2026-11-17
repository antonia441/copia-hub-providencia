export interface FiltrosRegistros {
  q: string;
  estado: string;
  spaceId: number | null;
  comuna: string;
  actividad: string;
  ocupacion: string;
  genero: string;
  rangoEdad: string;
  comoSupo: string;
  desde: string | null;
  hasta: string | null;
}

const RANGOS_EDAD: Record<string, [number, number]> = {
  menor30: [1, 29],
  '30-44': [30, 44],
  '45-59': [45, 59],
  mayor60: [60, 120],
};

export function rangoEdadValido(valor: string): boolean {
  return valor === '' || valor in RANGOS_EDAD;
}

export function limitesRangoEdad(valor: string): [number, number] | null {
  const r = RANGOS_EDAD[valor];
  return r ?? null;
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
    rangoEdad: rangoEdadValido(busqueda.get('rango_edad') ?? '')
      ? (busqueda.get('rango_edad') as string)
      : '',
    comoSupo: busqueda.get('como_supo') ?? '',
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
  if (filtros.rangoEdad) p.set('rango_edad', filtros.rangoEdad);
  if (filtros.comoSupo) p.set('como_supo', filtros.comoSupo);
  if (filtros.desde) p.set('desde', filtros.desde);
  if (filtros.hasta) p.set('hasta', filtros.hasta);
  return p.toString();
}

export const CAMPOS_FILTRO = CLAVES_VALIDAS;
