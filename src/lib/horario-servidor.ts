import { HORARIO, TZ } from './constantes';

interface Partes {
  anio: number;
  mes: number;
  dia: number;
  hora: number;
  minuto: number;
  segundo: number;
}

function partesEnChile(iso: string): Partes | null {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  const f = new Intl.DateTimeFormat('en-US', {
    timeZone: TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  });
  const partes: Record<string, number> = {};
  for (const p of f.formatToParts(d)) {
    if (p.type !== 'literal') partes[p.type] = Number(p.value);
  }
  if (!partes.year || !partes.month || !partes.day) return null;
  return {
    anio: partes.year,
    mes: partes.month,
    dia: partes.day,
    hora: partes.hour % 24,
    minuto: partes.minute,
    segundo: partes.second,
  };
}

/**
 * Validación en servidor de las reglas de horario del Hub:
 * lun–jue 08:30–18:00 · vie 08:30–17:00 · sáb/dom cerrado · bloques de 30 min.
 */
export function validarHorarioReserva({
  fecha,
  inicioIso,
  finIso,
  maxBloques = 1,
}: {
  fecha: string;
  inicioIso: string;
  finIso: string;
  maxBloques?: number;
}): { error?: string } {
  const ini = new Date(inicioIso);
  const fin = new Date(finIso);
  if (Number.isNaN(ini.getTime()) || Number.isNaN(fin.getTime())) {
    return { error: 'El horario seleccionado no es válido.' };
  }

  const pi = partesEnChile(inicioIso)!;
  const pf = partesEnChile(finIso)!;

  if (`${pi.anio}-${String(pi.mes).padStart(2, '0')}-${String(pi.dia).padStart(2, '0')}` !== fecha) {
    return { error: 'La fecha y el horario no coinciden.' };
  }
  if (pi.anio !== pf.anio || pi.mes !== pf.mes || pi.dia !== pf.dia) {
    return { error: 'La reserva no puede cruzar la medianoche.' };
  }
  if (fin.getTime() <= ini.getTime()) {
    return { error: 'La hora de fin debe ser posterior al inicio.' };
  }
  if (fin.getTime() <= Date.now()) {
    return { error: 'Ese horario ya pasó. Elige uno futuro.' };
  }

  const fechaDia = new Date(pi.anio, pi.mes - 1, pi.dia);
  const dow = fechaDia.getDay(); // 0=domingo, 6=sábado
  if (dow === 0 || dow === 6) {
    return { error: 'El espacio abre de lunes a viernes.' };
  }

  const [apH, apM] = HORARIO.apertura.split(':').map(Number);
  const [ciH, ciM] = (dow === 5 ? HORARIO.cierreViernes : HORARIO.cierreSemana)
    .split(':')
    .map(Number);

  if (pi.hora * 60 + pi.minuto < apH * 60 + apM) {
    return { error: 'El horario de apertura es 08:30.' };
  }
  if (pi.minuto % HORARIO.bloqueMinutos !== 0 || pf.minuto % HORARIO.bloqueMinutos !== 0) {
    return { error: 'Las reservas se hacen en bloques de 30 minutos.' };
  }
  if (pf.hora * 60 + pf.minuto > ciH * 60 + ciM) {
    return { error: dow === 5 ? 'Los viernes el cierre es a las 17:00.' : 'El cierre es a las 18:00.' };
  }

  const duracionMin = (fin.getTime() - ini.getTime()) / 60000;
  const maxMin = Math.max(1, maxBloques) * 60;
  if (duracionMin % HORARIO.bloqueMinutos !== 0) {
    return { error: 'La duración debe ser un múltiplo de 30 minutos.' };
  }
  if (duracionMin > maxMin) {
    return {
      error: `Este espacio permite reservar hasta ${maxBloques} ${maxBloques === 1 ? 'hora' : 'horas'} por reserva.`,
    };
  }

  return {};
}
