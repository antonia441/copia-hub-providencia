import type { Perfil } from '@/lib/auth';

export interface Espacio {
  id: number;
  nombre: string;
  tipo: 'cowork' | 'sala' | 'otro';
  piso: string | null;
  capacidad: number;
  descripcion?: string | null;
  reglas?: string | null;
  imagen_url: string | null;
  activo: boolean;
  max_bloques: number;
  max_horas_reserva?: number | null;
  requiere_aprobacion?: boolean;
  requiere_archivo?: boolean;
  solo_residentes?: boolean;
}

export interface Ocupacion {
  space_id: number;
  inicio: string;
  fin: string;
  estado: string;
  es_mia: boolean;
}

export interface Reserva {
  id: number;
  user_id: string;
  archivo_ruta?: string | null;
  archivo_nombre?: string | null;
  minutos_aprobados?: number | null;
  motivo_revision?: string | null;
  retiro_inicio?: string | null;
  retiro_fin?: string | null;
  space_id: number;
  inicio: string;
  fin: string;
  estado: string;
  snapshot: Record<string, unknown>;
  rut: string;
  nombre_completo: string;
  correo: string | null;
  comuna: string | null;
  actividad_providencia: string | null;
  celular: string | null;
  ocupacion: string | null;
  genero: string | null;
  edad?: number | null;
  como_supo_hub?: string | null;
  como_supo_otro?: string | null;
  acepta_datos: boolean;
  acepta_imagen: boolean;
  acepta_responsabilidad: boolean;
  aceptado_at: string | null;
  legal_version: string;
  checkin_at: string | null;
  checkout_at: string | null;
  cancelada_at: string | null;
  created_at: string;
}

export interface ReservaConEspacio extends Reserva {
  spaces: { nombre: string; piso: string | null; tipo: string } | null;
}

export interface TextoLegal {
  clave: string;
  version: string;
  texto: string;
}

/** Versión legal vigente (si las tres claves comparten versión, se guarda esa). */
export function versionLegalActual(textos: TextoLegal[]): string {
  if (!textos.length) return '';
  const versiones = [...new Set(textos.map((t) => t.version))];
  if (versiones.length === 1) return versiones[0];
  return textos.map((t) => `${t.clave}:${t.version}`).join(' | ');
}

export function superpone(
  aIni: string | Date,
  aFin: string | Date,
  bIni: string | Date,
  bFin: string | Date,
): boolean {
  return new Date(aIni).getTime() < new Date(bFin).getTime()
    && new Date(bIni).getTime() < new Date(aFin).getTime();
}

/** Copia de los datos del perfil que queda congelada en cada reserva. */
export function snapshotDelPerfil(perfil: Perfil): Record<string, unknown> {
  return {
    rut: perfil.rut,
    nombre_completo: perfil.nombre_completo,
    correo: perfil.correo,
    comuna: perfil.comuna,
    actividad_providencia: perfil.actividad_providencia,
    celular: perfil.celular,
    ocupacion: perfil.ocupacion,
    genero: perfil.genero,
    edad: perfil.edad ?? null,
    como_supo_hub: perfil.como_supo_hub ?? null,
    como_supo_otro: perfil.como_supo_otro ?? null,
  };
}
