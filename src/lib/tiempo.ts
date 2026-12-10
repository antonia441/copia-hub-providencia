import { HORARIO, TZ } from './constantes';

/** Formatea un timestamp a hora local de Chile (HH:mm). */
export function hh(ts: string | number | Date): string {
  return new Date(ts).toLocaleTimeString('es-CL', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: TZ,
  });
}

export function fechaTexto(ts: string | number | Date): string {
  return new Date(ts).toLocaleDateString('es-CL', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    timeZone: TZ,
  });
}

export function fechaHoraTexto(ts: string | number | Date): string {
  return `${fechaTexto(ts)} · ${hh(ts)}`;
}

/** Fecha local (YYYY-MM-DD) en America/Santiago. */
export function fechaLocal(ts: Date | number): string {
  return new Date(ts).toLocaleDateString('en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: TZ,
  });
}

/**
 * Minutos de desfase entre el reloj mural de una zona y UTC para un instante dado.
 * (positivo si la zona está adelantada)
 */
function offsetMinutos(zona: string, instante: Date): number {
  const f = new Intl.DateTimeFormat('en-US', {
    timeZone: zona,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  });
  const partes: Record<string, number> = {};
  for (const p of f.formatToParts(instante)) {
    if (p.type !== 'literal') partes[p.type] = Number(p.value);
  }
  const muroComoUtc = Date.UTC(
    partes.year,
    partes.month - 1,
    partes.day,
    partes.hour % 24,
    partes.minute,
    partes.second,
  );
  return Math.round((muroComoUtc - instante.getTime()) / 60000);
}

/** Convierte un Date "mural" de Chile en el instante UTC real (maneja el DST chileno). */
export function convertirLocalAUtc(mural: Date): Date {
  // mural.getTime() asume que la hora escrita es la del servidor; reconstruimos con Date.UTC
  const muro = Date.UTC(
    mural.getFullYear(),
    mural.getMonth(),
    mural.getDate(),
    mural.getHours(),
    mural.getMinutes(),
    mural.getSeconds(),
  );
  let instante = new Date(muro);
  for (let i = 0; i < 3; i++) {
    const desfase = offsetMinutos(TZ, instante);
    instante = new Date(muro - desfase * 60000);
  }
  return instante;
}

export interface BloqueHorario {
  inicio: Date;
  fin: Date;
  esPasado: boolean;
}

/**
 * Genera bloques de 30 minutos para una fecha local, según el horario del Hub.
 * Lunes a jueves 08:30–18:00 · viernes 08:30–17:00 · sáb/dom cerrado.
 */
export function bloquesDelDia(fecha: string): BloqueHorario[] {
  const [anio, mes, dia] = fecha.split('-').map(Number);
  const date = new Date(anio, mes - 1, dia);
  const diaSemana = date.getDay(); // 0=domingo, 6=sábado
  if (diaSemana === 0 || diaSemana === 6) return [];

  const cierre = diaSemana === 5 ? HORARIO.cierreViernes : HORARIO.cierreSemana;
  const [apH, apM] = HORARIO.apertura.split(':').map(Number);
  const [ciH, ciM] = cierre.split(':').map(Number);
  const ahora = new Date();

  const bloques: BloqueHorario[] = [];
  for (
    let minutos = apH * 60 + apM;
    minutos + HORARIO.bloqueMinutos <= ciH * 60 + ciM;
    minutos += HORARIO.bloqueMinutos
  ) {
    const inicio = convertirLocalAUtc(
      new Date(anio, mes - 1, dia, Math.floor(minutos / 60), minutos % 60, 0, 0),
    );
    const fin = new Date(inicio.getTime() + HORARIO.bloqueMinutos * 60000);
    bloques.push({ inicio, fin, esPasado: fin.getTime() <= ahora.getTime() });
  }
  return bloques;
}

/** Suma N días a una fecha local, devolviendo YYYY-MM-DD. */
export function sumarDias(fecha: string, dias: number): string {
  const [anio, mes, dia] = fecha.split('-').map(Number);
  const d = new Date(anio, mes - 1, dia + dias);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate(),
  ).padStart(2, '0')}`;
}

/** Lista de fechas (YYYY-MM-DD) desde hoy hasta N días. */
export function proximasFechas(n: number): string[] {
  const hoy = fechaLocal(Date.now());
  return Array.from({ length: n }, (_, i) => sumarDias(hoy, i));
}

export function diaEsValido(fecha: string): { valido: boolean; motivo?: string } {
  const [anio, mes, dia] = fecha.split('-').map(Number);
  const date = new Date(anio, mes - 1, dia);
  const dow = date.getDay();
  if (dow === 0 || dow === 6) {
    return { valido: false, motivo: 'El espacio abre de lunes a viernes.' };
  }
  if (!bloquesDelDia(fecha).length) {
    return { valido: false, motivo: 'El espacio abre de lunes a viernes.' };
  }
  return { valido: true };
}
