'use client';

import { useCallback, useMemo, useState } from 'react';
import { useActionState } from 'react';
import Link from 'next/link';
import { crearReserva, type EstadoAccion } from './actions';
import {
  bloquesDelDia,
  convertirLocalAUtc,
  fechaLocal,
  fechaTexto,
  hh,
} from '@/lib/tiempo';
import { superpone, type Espacio, type Ocupacion, type TextoLegal } from '@/lib/reservas';
import { ReservationProgress } from '@/components/ReservationProgress';
import { ReservationSummary } from '@/components/ReservationSummary';
import { EventRequestForm } from './EventRequestForm';

interface PerfilResumen {
  id: string;
  nombre_completo: string;
  rut: string;
  correo: string;
  comuna: string;
  actividad_providencia: string;
  celular: string;
  ocupacion: string;
  genero: string;
  edad?: number | null;
  como_supo_hub?: string | null;
  como_supo_otro?: string | null;
}

interface Props {
  espacios: Espacio[];
  legales: TextoLegal[];
  ocupacion: Ocupacion[];
  fechas: string[];
  perfil: PerfilResumen;
  versionLegal: string;
  espacioInicial?: number | null;
  saldosPorFecha: Record<string, number>;
  limiteSemanal: number;
  limiteMensual: number;
  usadoMensual: number;
}

const inicial: EstadoAccion = {};

function nombreEspacio(espacio: Espacio): string {
  if (/charla|actividad/i.test(espacio.nombre)) return 'Evento';
  if (/prototipado/i.test(espacio.nombre)) return 'Laboratorio de impresión';
  if (espacio.solo_residentes) return 'Residencia';
  return espacio.nombre;
}

function etiquetaFecha(fecha: string, fechas: string[]): string {
  const idx = fechas.indexOf(fecha);
  const base = fechaTexto(`${fecha}T12:00:00`);
  if (idx === 0) return `Hoy · ${base}`;
  if (idx === 1) return `Mañana · ${base}`;
  return base.charAt(0).toUpperCase() + base.slice(1);
}

export function ReservarForm({
  espacios,
  legales,
  ocupacion,
  fechas,
  perfil,
  versionLegal,
  espacioInicial,
  saldosPorFecha,
  limiteSemanal,
  limiteMensual,
  usadoMensual,
}: Props) {
  const [estado, action, pendiente] = useActionState(crearReserva, inicial);

  const primeraValida = fechas.find((f) => bloquesDelDia(f).length > 0) ?? fechas[0];
  const [paso, setPaso] = useState<1 | 2 | 3>(1);
  const [spaceId, setSpaceId] = useState<number>(
    espacioInicial && espacios.some((e) => e.id === espacioInicial)
      ? espacioInicial
      : (espacios[0]?.id ?? 0),
  );
  const [fecha, setFecha] = useState<string>(primeraValida);
  const [inicio, setInicio] = useState<string | null>(null);
  const [duracionMin, setDuracionMin] = useState(60);
  const [checks, setChecks] = useState({ datos: false, imagen: false, responsabilidad: false });
  const [mensajeLocal, setMensajeLocal] = useState('');

  const espacio = espacios.find((e) => e.id === spaceId) ?? null;
  const saldoSemanal = saldosPorFecha[fecha] ?? limiteSemanal;
  const requiereArchivo = espacio?.requiere_archivo === true;
  const requiereRevision = requiereArchivo || espacio?.requiere_aprobacion === true;
  const esCowork = espacio?.tipo === 'cowork' && !espacio.solo_residentes;
  const esEvento = !!espacio && /charla|actividad/i.test(espacio.nombre);
  const esLaboratorio = !!espacio && /laboratorio de impresión|prototipado/i.test(espacio.nombre);
  const esSala = !!espacio && espacio.tipo === 'sala';
  const esResidencia = !!espacio && espacio.solo_residentes;
  const bloques = useMemo(() => bloquesDelDia(fecha), [fecha]);
  const ocupadas = useMemo(
    () => ocupacion.filter((o) => o.space_id === spaceId),
    [ocupacion, spaceId],
  );

  const ocupacionDelBloque = useCallback((inicio: Date, fin: Date) => {
    return ocupadas.filter(
      (reserva) =>
        reserva.estado !== 'evento' &&
        superpone(
          inicio.toISOString(),
          fin.toISOString(),
          reserva.inicio,
          reserva.fin,
        ),
    );
  }, [ocupadas]);

  const bloqueConEvento = useCallback((inicio: Date, fin: Date) => {
    return ocupadas.some(
      (reserva) =>
        reserva.estado === 'evento' &&
        superpone(
          inicio.toISOString(),
          fin.toISOString(),
          reserva.inicio,
          reserva.fin,
        ),
    );
  }, [ocupadas]);

  const tramoSinPuestos = useCallback((inicio: Date, fin: Date) => {
    if (!esCowork) return false;
    return bloques.some((bloque) => {
      const bloqueDentro =
        bloque.inicio.getTime() < fin.getTime()
        && bloque.fin.getTime() > inicio.getTime();
      return bloqueDentro
        && ocupacionDelBloque(bloque.inicio, bloque.fin).length >= (espacio?.capacidad ?? 52);
    });
  }, [bloques, esCowork, espacio?.capacidad, ocupacionDelBloque]);

  const inicioDate = useMemo(
    () => (inicio ? new Date(inicio) : null),
    [inicio],
  );
  const finDate = useMemo(
    () =>
      inicioDate
        ? new Date(inicioDate.getTime() + duracionMin * 60000)
        : null,
    [inicioDate, duracionMin],
  );
  const finIso = useMemo(
    () =>
      inicio
        ? new Date(new Date(inicio).getTime() + duracionMin * 60000).toISOString()
        : null,
    [inicio, duracionMin],
  );

  const conflicto = useMemo(() => {
    if (!inicio || !finIso) return null;
    if (esCowork && tramoSinPuestos(inicioDate ?? new Date(inicio), finDate ?? new Date(finIso))) {
      return { estado: 'sin_puestos' };
    }
    const o = ocupadas.find((r) =>
      r.estado !== 'evento' && superpone(inicio, finIso, r.inicio, r.fin),
    );
    return o ?? null;
  }, [inicio, finIso, ocupadas, esCowork, inicioDate, finDate, tramoSinPuestos]);

  const maxHoras = espacio?.max_horas_reserva ?? espacio?.max_bloques ?? 1;
  const ultimoBloque = bloques[bloques.length - 1];
  const inicioBaseCowork = inicioDate ?? bloques[0]?.inicio;
  const maxDuracion = esCowork
    ? ultimoBloque && inicioBaseCowork
      ? Math.max(
          30,
          Math.floor(
            (ultimoBloque.fin.getTime() - inicioBaseCowork.getTime()) / 60000,
          ),
        )
      : 30
    : Math.max(1, maxHoras) * 60;
  const opcionesDuracion = Array.from(
    { length: Math.floor(maxDuracion / 30) },
    (_, i) => (i + 1) * 30,
  ).filter((minutos) => {
    if (esSala && minutos < 60) return false;
    if (!inicioDate) return true;
    const finCandidato = new Date(inicioDate.getTime() + minutos * 60000);
    const bloque = bloques[bloques.length - 1];
    if (bloque && finCandidato.getTime() > bloque.fin.getTime()) return false;
    return !ocupadas.some((r) =>
      r.estado !== 'evento' &&
      (esCowork
        ? tramoSinPuestos(inicioDate, finCandidato)
        : superpone(inicioDate.toISOString(), finCandidato.toISOString(), r.inicio, r.fin)),
    );
  });

  const seleccionValida =
    !!espacio &&
    !!fecha &&
    !!inicio &&
    !!finDate &&
    !conflicto &&
    opcionesDuracion.includes(duracionMin);
  const horasReserva = duracionMin / 60;
  const superaSaldoSemanal =
    esLaboratorio && !requiereArchivo && horasReserva > saldoSemanal;
  const disponibilidadCowork = bloques.some((bloque) => {
    if (bloque.esPasado) return false;
    return !bloqueConEvento(bloque.inicio, bloque.fin)
      && ocupacionDelBloque(bloque.inicio, bloque.fin).length < (espacio?.capacidad ?? 52);
  });
  const horasApertura = bloques.length
    ? (bloques[bloques.length - 1].fin.getTime() - bloques[0].inicio.getTime()) / 3600000
    : 0;
  const horasOcupadasLab = ocupadas
    .filter((reserva) => fechaLocal(new Date(reserva.inicio)) === fecha)
    .reduce(
      (total, reserva) =>
        total + (new Date(reserva.fin).getTime() - new Date(reserva.inicio).getTime()) / 3600000,
      0,
    );

  const todasAceptadas = checks.datos && checks.imagen && checks.responsabilidad;

  function elegirBloque(b: { inicio: Date; fin: Date; esPasado: boolean }) {
    if (b.esPasado) {
      setMensajeLocal('Ese bloque ya pasó. Elige un horario futuro.');
      return;
    }
    const ocupada = ocupadas.find((r) =>
      r.estado !== 'evento' &&
      superpone(
        b.inicio.toISOString(),
        b.fin.toISOString(),
        r.inicio,
        r.fin,
      ),
    );
    if (esCowork && ocupacionDelBloque(b.inicio, b.fin).length >= (espacio?.capacidad ?? 52)) {
      setMensajeLocal('No hay puestos disponibles para ese horario.');
      return;
    }
    if (bloqueConEvento(b.inicio, b.fin)) {
      setMensajeLocal('Ese horario está reservado para un evento.');
      return;
    }
    if (ocupada) {
      setMensajeLocal(ocupada.es_mia ? 'Ese bloque ya es tu reserva.' : 'Ese bloque está ocupado.');
      return;
    }
    setMensajeLocal('');
    setInicio(b.inicio.toISOString());
    // Si la duración actual ya no sirve, usa la mayor disponible.
    const finConActual = new Date(b.inicio.getTime() + duracionMin * 60000);
    const actualChoca = esCowork
      ? tramoSinPuestos(b.inicio, finConActual)
      : ocupadas.some((r) =>
        superpone(b.inicio.toISOString(), finConActual.toISOString(), r.inicio, r.fin),
    );
    if (actualChoca) {
      const ultimoLibre = Array.from(
        { length: Math.floor(maxDuracion / 30) },
        (_, i) => (i + 1) * 30,
      )
        .reverse()
        .find((minutos) => {
          const f = new Date(b.inicio.getTime() + minutos * 60000);
          const bloque = bloques[bloques.length - 1];
          if (bloque && f.getTime() > bloque.fin.getTime()) return false;
          return esCowork
            ? !tramoSinPuestos(b.inicio, f)
            : !ocupadas.some((r) =>
              superpone(b.inicio.toISOString(), f.toISOString(), r.inicio, r.fin),
          );
        });
      if (ultimoLibre) setDuracionMin(ultimoLibre);
    }
  }

  function cambiarEspacio(id: number) {
    setSpaceId(id);
    setInicio(null);
    setMensajeLocal('');
    setDuracionMin(60);
    setPaso(2);
  }

  function cambiarIngresoResidencia(valor: string) {
    const coincidencia = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(valor);
    if (!coincidencia) {
      setInicio(null);
      return;
    }
    const [, anio, mes, dia, hora, minuto] = coincidencia.map(Number);
    const fechaSeleccionada = new Date(anio, mes - 1, dia);
    const cierre = fechaSeleccionada.getDay() === 5 ? 17 : 18;
    if (hora >= cierre) {
      setInicio(null);
      setMensajeLocal(`La residencia cierra a las ${cierre}:00 ese día.`);
      return;
    }
    const ingreso = convertirLocalAUtc(
      new Date(anio, mes - 1, dia, hora, minuto, 0, 0),
    );
    const fin = convertirLocalAUtc(
      new Date(anio, mes - 1, dia, cierre, 0, 0, 0),
    );
    setFecha(`${anio}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`);
    setInicio(ingreso.toISOString());
    setDuracionMin(Math.max(30, Math.round((fin.getTime() - ingreso.getTime()) / 60000)));
  }

  function continuar() {
    if (!seleccionValida) {
      setMensajeLocal('Completa la selección con un bloque libre.');
      return;
    }
    setMensajeLocal('');
    setPaso(3);
  }

  const legalPorClave = (clave: string) => legales.find((l) => l.clave === clave)?.texto ?? '';

  return (
    <div className="space-y-6">
      <ReservationProgress paso={paso} />

      {mensajeLocal && (
        <p role="alert" className="rounded-lg bg-alertbg px-3 py-2 text-sm text-alert">
          {mensajeLocal}
        </p>
      )}

      {paso === 1 && (
        <section className="surface-raised aparecer p-5 sm:p-6">
          <p className="eyebrow">Paso 1</p>
          <h2 className="mt-2">Elige el espacio</h2>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {espacios.map((e) => (
              <button
                key={e.id}
                type="button"
                onClick={() => cambiarEspacio(e.id)}
                className="rounded-control border border-edge bg-surface p-4 text-left font-semibold transition-[border-color,background-color,box-shadow] hover:border-brand/50 hover:bg-brandbg hover:shadow-subtle"
              >
                {nombreEspacio(e)}
              </button>
            ))}
          </div>
        </section>
      )}

      {paso === 2 && (
        esEvento ? (
          <EventRequestForm spaceId={spaceId} onBack={() => setPaso(1)} />
        ) : esResidencia ? (
          <section className="surface-raised aparecer p-5 sm:p-6">
            <p className="eyebrow">Residencia</p>
            <h2 className="mt-2">Anota tu hora de ingreso</h2>
            <p className="mt-2 text-sm text-mute">
              Al continuar, la residencia quedará activa y podrás registrar tu salida
              desde Mis reservas.
            </p>
            <label htmlFor="ingreso_residencia" className="etiqueta mt-5">
              Fecha y hora de ingreso *
            </label>
            <input
              id="ingreso_residencia"
              type="datetime-local"
              required
              className="input"
              onChange={(event) => cambiarIngresoResidencia(event.currentTarget.value)}
            />
            <div className="mt-5 flex flex-wrap justify-between gap-3">
              <button type="button" className="btn btn-sec" onClick={() => setPaso(1)}>
                Volver
              </button>
              <button
                type="button"
                className="btn"
                onClick={continuar}
                disabled={!seleccionValida}
              >
                Continuar
              </button>
            </div>
          </section>
        ) : (
        <div className="grid gap-6 aparecer lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="space-y-5">
          <section className="surface-raised p-5 sm:p-6">
            <p className="eyebrow">Paso 2</p>
            <h2 className="mt-2">Elige la fecha y el bloque</h2>
            {esCowork && (
              <p className={`mt-3 rounded-control px-3 py-2 text-sm ${
                disponibilidadCowork ? 'bg-okbg text-ok' : 'bg-badbg text-bad'
              }`}>
                <b>{disponibilidadCowork ? 'Hay puestos disponibles' : 'Sin puestos disponibles'}</b>
                {' · Este espacio no posee un límite de tiempo · aforo máximo: 52'}
              </p>
            )}
            {esLaboratorio && (
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                <p className="rounded-control bg-brandbg px-3 py-2 text-sm text-brand-deep">
                  <b>{Math.max(0, horasApertura - horasOcupadasLab).toFixed(1)} h</b> disponibles
                </p>
                <p className="rounded-control bg-section px-3 py-2 text-sm text-mute">
                  <b>{horasOcupadasLab.toFixed(1)} h</b> ocupadas
                </p>
              </div>
            )}
            {esCowork && (
              <p className="mt-3 rounded-control bg-brandbg px-3 py-2 text-sm text-brand-deep">
                Respeta el horario de cierre ({fechaTexto(fecha)}:{' '}
                {new Date(fecha).getDay() === 5 ? '17:00' : '18:00'}) y retírate puntualmente.
              </p>
            )}
            {esSala && (
              <div className="mb-4 rounded-control bg-brandbg px-3 py-2 text-sm text-brand-deep">
                <b>1. Elige fecha y hora.</b>{' '}
                Después selecciona una duración entre 1 y 3 horas.
              </div>
            )}
            <div className="mb-4 flex flex-wrap gap-2">
              {fechas.map((f) => {
                const cerrado = bloquesDelDia(f).length === 0;
                return (
                  <button
                    key={f}
                    type="button"
                    disabled={cerrado}
                    onClick={() => {
                      setFecha(f);
                      setInicio(null);
                      setMensajeLocal('');
                    }}
                    aria-pressed={f === fecha}
                    title={cerrado ? 'Cerrado' : undefined}
                    className={`rounded-lg border px-3 py-2 text-sm transition-colors ${
                      f === fecha
                        ? 'border-brand-deep bg-brandbg font-bold text-ink'
                        : cerrado
                          ? 'cursor-not-allowed border-line text-mute opacity-50'
                          : 'border-edge bg-surface hover:bg-brandbg'
                    }`}
                  >
                    {etiquetaFecha(f, fechas)}
                  </button>
                );
              })}
            </div>

            {requiereRevision && (
              <p className="rounded-lg bg-alertbg px-3 py-2 text-sm text-alert">
                Este espacio requiere aprobación del Hub: tu reserva quedará{' '}
                <b>pendiente de aprobación</b> hasta que la revisen.
              </p>
            )}

            {bloques.length === 0 ? (
              <p className="text-sm text-bad">
                Sábado y domingo el espacio permanece cerrado.
              </p>
            ) : (
              <>
                <div className="mb-3 rounded-md bg-ink py-1.5 text-center text-xs font-bold uppercase tracking-[0.2em] text-base">
                  Elige tu horario
                </div>
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">
                  {bloques.map((b) => {
                    const iniIso = b.inicio.toISOString();
                    const finIso = b.fin.toISOString();
                    const ocupacionBloque = ocupacionDelBloque(b.inicio, b.fin);
                    const eventoBloque = bloqueConEvento(b.inicio, b.fin);
                    const puestosDisponibles = esCowork
                      ? Math.max(0, (espacio?.capacidad ?? 52) - ocupacionBloque.length)
                      : null;
                    const ocupada = ocupadas.find((r) =>
                      r.estado !== 'evento' &&
                      superpone(iniIso, finIso, r.inicio, r.fin),
                    );
                    const esMia = ocupada?.es_mia;
                    const seleccionado =
                      inicio === iniIso ||
                      (!!inicio &&
                        !!finDate &&
                        new Date(iniIso).getTime() >= new Date(inicio).getTime() &&
                        new Date(iniIso).getTime() < finDate.getTime() &&
                        !conflicto);
                    let clase = 'border-brand bg-surface hover:bg-brandbg';
                    let estadoTxt = 'Libre';
                    if (b.esPasado) {
                      clase = 'cursor-not-allowed border-line bg-section text-mute opacity-60';
                      estadoTxt = 'Pasó';
                    } else if (eventoBloque) {
                      clase = 'cursor-not-allowed border-transparent bg-badbg text-bad';
                      estadoTxt = 'Evento';
                    } else if (esCowork && puestosDisponibles === 0) {
                      clase = 'cursor-not-allowed border-transparent bg-badbg text-bad';
                      estadoTxt = 'Completo';
                    } else if (esMia) {
                      clase = 'cursor-default border-transparent bg-okbg text-ok';
                      estadoTxt = 'Tu reserva';
                    } else if (ocupada && !esCowork) {
                      clase = 'cursor-not-allowed border-transparent bg-badbg text-bad';
                      estadoTxt = 'Ocupado';
                    } else if (seleccionado) {
                      clase = 'border-brand-deep bg-brand-deep text-onbrand';
                      estadoTxt = 'Elegido';
                    }
                    return (
                      <button
                        key={iniIso}
                        type="button"
                        disabled={
                          b.esPasado
                          || eventoBloque
                          || (!esCowork && !!ocupada)
                          || (esCowork && puestosDisponibles === 0)
                        }
                        onClick={() => elegirBloque(b)}
                        aria-pressed={seleccionado}
                        className={`rounded-lg border px-2 py-2 text-center text-sm transition-colors ${clase}`}
                      >
                        <span className="block font-bold">{hh(b.inicio)}</span>
                        <span className="block text-xs">
                          {esCowork && puestosDisponibles !== null && !b.esPasado
                            ? `${puestosDisponibles} puestos`
                            : estadoTxt}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="mt-4 flex flex-wrap items-end gap-4">
                  {!esCowork && !esLaboratorio && (
                    <div>
                      <label htmlFor="duracion" className="etiqueta">
                        {esSala ? '2. Duración' : 'Duración'}
                      </label>
                      <select
                        id="duracion"
                        value={duracionMin}
                        onChange={(e) => setDuracionMin(Number(e.target.value))}
                        disabled={!inicio}
                        className="input"
                      >
                        {opcionesDuracion.map((min) => (
                          <option key={min} value={min}>
                            {min >= 60
                              ? `${min / 60} h${min % 60 ? ` ${min % 60} min` : ''}`
                              : `${min} min`}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                  {inicio && finDate && (
                    <p className="pb-2 text-sm text-mute">
                      <b className="text-ink">{hh(inicio)} a {hh(finDate)}</b> ·{' '}
                      {duracionMin >= 60
                        ? `${duracionMin / 60} h${duracionMin % 60 ? ` ${duracionMin % 60} min` : ''}`
                        : `${duracionMin} min`}
                    </p>
                  )}
                </div>

                {conflicto && (
                  <p role="alert" className="mt-2 rounded-lg bg-badbg px-3 py-2 text-sm text-bad">
                    Ese tramo se solapa con otra reserva. Ajusta la duración o el inicio.
                  </p>
                )}

              </>
            )}

            <div className="mt-5 flex flex-wrap justify-between gap-3">
              <button type="button" className="btn btn-sec" onClick={() => setPaso(1)}>
                Volver
              </button>
              {inicio && (
                <button type="button" className="btn" onClick={continuar} disabled={!seleccionValida}>
                  Confirmar
                </button>
              )}
            </div>
          </section>
          </div>
          {inicio && (
            <ReservationSummary
              espacio={espacio ? nombreEspacio(espacio) : undefined}
              piso={espacio?.piso}
              fecha={fecha}
              inicio={inicio}
              fin={finDate}
              duracionMin={duracionMin}
              requiereRevision={requiereRevision}
              mostrarCupoMensual={esLaboratorio}
              limiteMensual={limiteMensual}
              usadoMensual={usadoMensual}
            />
          )}
        </div>
        )
      )}

      {paso === 3 && (
        <form action={action} className="space-y-5 aparecer" aria-describedby={estado.error ? 'error-reserva' : undefined}>
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="space-y-5">
          <section className="surface-raised p-5 sm:p-6">
            <p className="eyebrow">Paso 3</p>
            <h2 className="mt-2">Confirma tus datos</h2>
            <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
              <div><dt className="text-mute">Nombre</dt><dd className="font-semibold">{perfil.nombre_completo}</dd></div>
              <div><dt className="text-mute">RUT</dt><dd className="font-semibold">{perfil.rut}</dd></div>
              <div><dt className="text-mute">Correo</dt><dd className="font-semibold">{perfil.correo}</dd></div>
              <div><dt className="text-mute">Celular</dt><dd className="font-semibold">{perfil.celular}</dd></div>
              <div><dt className="text-mute">Comuna</dt><dd className="font-semibold">{perfil.comuna}</dd></div>
              <div><dt className="text-mute">Actividad en Providencia</dt><dd className="font-semibold">{perfil.actividad_providencia}</dd></div>
              <div><dt className="text-mute">Ocupación</dt><dd className="font-semibold">{perfil.ocupacion}</dd></div>
              <div><dt className="text-mute">Género</dt><dd className="font-semibold">{perfil.genero}</dd></div>
              <div><dt className="text-mute">Edad</dt><dd className="font-semibold">{perfil.edad ?? '—'}</dd></div>
              <div><dt className="text-mute">Cómo supo del Hub</dt><dd className="font-semibold">{perfil.como_supo_hub === 'otro' ? perfil.como_supo_otro : perfil.como_supo_hub}</dd></div>
            </dl>
            <p className="mt-3 text-xs text-mute">
              Estos datos quedan copiados en la reserva. Si necesitas corregirlos, ve a{' '}
              <Link href="/perfil" className="font-semibold text-brand-deep underline">Mi perfil</Link>{' '}
              antes de reservar.
            </p>
          </section>

          <section className="surface-raised p-5 sm:p-6">
            <p className="eyebrow">Confirmación</p>
            <h2 className="mt-2">Declaraciones y revisión</h2>
            {superaSaldoSemanal && <p role="alert" className="text-sm text-bad">La duración elegida supera tu cupo mensual. Elige un bloque más corto.</p>}

            {requiereArchivo && (
              <div className="mb-4 space-y-3 rounded-control border border-edge bg-section p-4">
                <div>
                  <p className="font-semibold">Archivo para revisión *</p>
                  <p className="mt-1 text-sm text-mute">
                    Adjunta el archivo que el Hub debe aprobar antes de habilitar el retiro.
                  </p>
                </div>
                <label htmlFor="archivo" className="btn btn-sec w-full cursor-pointer sm:w-auto">
                  Subir archivo
                </label>
                <input id="archivo" name="archivo" type="file" required className="sr-only"
                  onChange={(evento) => {
                    const campo = evento.currentTarget;
                    campo.setCustomValidity((campo.files?.[0]?.size ?? 0) > 4 * 1024 * 1024
                      ? 'El archivo puede pesar hasta 4 MB.' : '');
                    if (!campo.validity.valid && campo.files?.length) campo.reportValidity();
                  }}
                />
                <p className="text-xs text-mute">Máximo 4 MB. El archivo se revisará antes de habilitar el retiro.</p>
              </div>
            )}

            <fieldset className="space-y-3">
              <legend className="mb-2 text-sm font-semibold">
                Declaraciones obligatorias ({versionLegal ? `versión ${versionLegal}` : 'sin versión'})
              </legend>

              {([
                ['datos', 'Datos personales', 'acepta_datos', 'datos_personales'],
                ['imagen', 'Uso de imagen', 'acepta_imagen', 'uso_imagen'],
                ['responsabilidad', 'Responsabilidad', 'acepta_responsabilidad', 'responsabilidad'],
              ] as const).map(([llave, titulo, nombre, clave]) => (
                <label
                  key={llave}
                  htmlFor={`legal-${llave}`}
                  className="flex cursor-pointer gap-3 rounded-lg border border-edge bg-surface p-3 transition-colors hover:bg-brandbg"
                >
                  <input
                    id={`legal-${llave}`}
                    name={nombre}
                    type="checkbox"
                    value="true"
                    checked={checks[llave]}
                    onChange={(e) => setChecks((c) => ({ ...c, [llave]: e.target.checked }))}
                    className="mt-1 h-5 w-5 shrink-0 accent-brand-deep"
                  />
                  <span>
                    <span className="block font-semibold">{titulo} *</span>
                    <span className="block text-sm text-mute">{legalPorClave(clave)}</span>
                  </span>
                </label>
              ))}
            </fieldset>

            {!todasAceptadas && (
              <p className="mt-2 text-xs text-alert">
                Debes marcar las tres casillas para habilitar &quot;Reservar&quot;.
              </p>
            )}
          </section>

          {estado.error && (
            <p id="error-reserva" role="alert" className="rounded-lg bg-badbg px-3 py-2 text-sm text-bad">
              {estado.error}
            </p>
          )}

          <input type="hidden" name="space_id" value={spaceId} />
          <input type="hidden" name="fecha" value={fecha} />
          <input type="hidden" name="residencia" value={esResidencia ? 'true' : 'false'} />
          <input type="hidden" name="inicio" value={inicio ?? ''} />
          <input type="hidden" name="fin" value={finDate?.toISOString() ?? ''} />

          <div className="flex flex-wrap justify-between gap-3">
            <button type="button" className="btn btn-sec" onClick={() => setPaso(2)}>
              Volver
            </button>
            <button type="submit" className="btn" disabled={pendiente || !todasAceptadas || superaSaldoSemanal}>
              {pendiente ? 'Enviando…' : requiereRevision ? 'Enviar a revisión' : 'Reservar'}
            </button>
          </div>
          </div>
          <ReservationSummary
            espacio={espacio ? nombreEspacio(espacio) : undefined}
            piso={espacio?.piso}
            fecha={fecha}
            inicio={inicio}
            fin={finDate}
            duracionMin={duracionMin}
            requiereRevision={requiereRevision}
            mostrarCupoMensual={esLaboratorio}
            limiteMensual={limiteMensual}
            usadoMensual={usadoMensual}
          />
          </div>
        </form>
      )}
    </div>
  );
}
