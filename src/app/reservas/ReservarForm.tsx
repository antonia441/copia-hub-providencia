'use client';

import { useMemo, useState } from 'react';
import { useActionState } from 'react';
import Link from 'next/link';
import { crearReserva, type EstadoAccion } from './actions';
import { bloquesDelDia, fechaTexto, hh } from '@/lib/tiempo';
import { superpone, type Espacio, type Ocupacion, type TextoLegal } from '@/lib/reservas';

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
}

const inicial: EstadoAccion = {};

function etiquetaFecha(fecha: string, fechas: string[]): string {
  const idx = fechas.indexOf(fecha);
  const base = fechaTexto(`${fecha}T12:00:00`);
  if (idx === 0) return `Hoy · ${base}`;
  if (idx === 1) return `Mañana · ${base}`;
  return base.charAt(0).toUpperCase() + base.slice(1);
}

export function ReservarForm({ espacios, legales, ocupacion, fechas, perfil, versionLegal, espacioInicial, saldosPorFecha, limiteSemanal }: Props) {
  const [estado, action, pendiente] = useActionState(crearReserva, inicial);

  const primeraValida = fechas.find((f) => bloquesDelDia(f).length > 0) ?? fechas[0];
  const [paso, setPaso] = useState<1 | 2>(1);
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
  const requiereRevision = requiereArchivo || espacio?.requiere_aprobacion;
  const bloques = useMemo(() => bloquesDelDia(fecha), [fecha]);
  const ocupadas = useMemo(
    () => ocupacion.filter((o) => o.space_id === spaceId),
    [ocupacion, spaceId],
  );

  const inicioDate = inicio ? new Date(inicio) : null;
  const finDate = inicioDate ? new Date(inicioDate.getTime() + duracionMin * 60000) : null;
  const finIso = useMemo(
    () =>
      inicio
        ? new Date(new Date(inicio).getTime() + duracionMin * 60000).toISOString()
        : null,
    [inicio, duracionMin],
  );

  const conflicto = useMemo(() => {
    if (!inicio || !finIso) return null;
    const o = ocupadas.find((r) => superpone(inicio, finIso, r.inicio, r.fin));
    return o ?? null;
  }, [inicio, finIso, ocupadas]);

  const maxHoras = espacio?.max_horas_reserva ?? espacio?.max_bloques ?? 1;
  const maxDuracion = Math.max(1, maxHoras) * 60;
  const opcionesDuracion = Array.from(
    { length: Math.floor(maxDuracion / 30) },
    (_, i) => (i + 1) * 30,
  ).filter((minutos) => {
    if (!inicioDate) return true;
    const finCandidato = new Date(inicioDate.getTime() + minutos * 60000);
    const bloque = bloques[bloques.length - 1];
    if (bloque && finCandidato.getTime() > bloque.fin.getTime()) return false;
    return !ocupadas.some((r) =>
      superpone(inicioDate.toISOString(), finCandidato.toISOString(), r.inicio, r.fin),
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
  const superaSaldoSemanal = !requiereArchivo && horasReserva > saldoSemanal;

  const todasAceptadas = checks.datos && checks.imagen && checks.responsabilidad;

  function elegirBloque(b: { inicio: Date; fin: Date; esPasado: boolean }) {
    if (b.esPasado) {
      setMensajeLocal('Ese bloque ya pasó. Elige un horario futuro.');
      return;
    }
    const ocupada = ocupadas.find((r) => superpone(
      b.inicio.toISOString(),
      b.fin.toISOString(),
      r.inicio,
      r.fin,
    ));
    if (ocupada) {
      setMensajeLocal(ocupada.es_mia ? 'Ese bloque ya es tu reserva.' : 'Ese bloque está ocupado.');
      return;
    }
    setMensajeLocal('');
    setInicio(b.inicio.toISOString());
    // Si la duración actual ya no sirve, usa la mayor disponible.
    const finConActual = new Date(b.inicio.getTime() + duracionMin * 60000);
    const actualChoca = ocupadas.some((r) =>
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
          return !ocupadas.some((r) =>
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
  }

  function continuar() {
    if (!seleccionValida) {
      setMensajeLocal('Completa la selección con un bloque libre.');
      return;
    }
    setMensajeLocal('');
    setPaso(2);
  }

  const legalPorClave = (clave: string) => legales.find((l) => l.clave === clave)?.texto ?? '';

  return (
    <div className="space-y-4">
      {/* Pasos */}
      <ol className="flex flex-wrap items-center gap-2 text-sm" aria-label="Progreso">
        <li className={`tag ${paso === 1 ? 't-checkin' : 't-finalizada'}`}>1 · Espacio y horario</li>
        <li className={`tag ${paso === 2 ? 't-checkin' : 't-finalizada'}`}>2 · Confirmar y declaraciones</li>
      </ol>

      {mensajeLocal && (
        <p role="alert" className="rounded-lg bg-alertbg px-3 py-2 text-sm text-alert">
          {mensajeLocal}
        </p>
      )}

      {paso === 1 && (
        <div className="space-y-5 aparecer">
          <section className="panel">
            <h2 className="mb-3">1. Elige el espacio</h2>
            <div className="flex flex-wrap gap-2">
              {espacios.map((e) => (
                <button
                  key={e.id}
                  type="button"
                  onClick={() => cambiarEspacio(e.id)}
                  aria-pressed={e.id === spaceId}
                  className={`rounded-lg border px-3 py-2 text-left transition-colors ${
                    e.id === spaceId
                      ? 'border-brand-deep bg-brandbg text-ink'
                      : 'border-edge bg-surface hover:bg-brandbg'
                  }`}
                >
                  <span className="block font-semibold">{e.nombre}</span>
                  <span className="block text-xs text-mute">
                    {e.piso ?? '·'} · {e.capacidad} personas · máx.{' '}
                    {(e.max_horas_reserva ?? e.max_bloques)}{' '}
                    {(e.max_horas_reserva ?? e.max_bloques) === 1 ? 'hora' : 'horas'}
                    {e.requiere_archivo ? ' · requiere archivo y revisión' : e.requiere_aprobacion ? ' · requiere aprobación' : ''}
                  </span>
                </button>
              ))}
            </div>
          </section>

          <section className="panel">
            <h2 className="mb-3">2. Elige la fecha y el bloque</h2>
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
                <p className="mb-3 rounded-lg bg-brandbg px-3 py-2 text-sm text-brand-deep">Saldo semanal: <b>{saldoSemanal.toFixed(1)} h</b> de {limiteSemanal} h. Tu cupo se descuenta al confirmar y está vinculado a tu RUT.</p>
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">
                  {bloques.map((b) => {
                    const iniIso = b.inicio.toISOString();
                    const finIso = b.fin.toISOString();
                    const ocupada = ocupadas.find((r) => superpone(iniIso, finIso, r.inicio, r.fin));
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
                    } else if (esMia) {
                      clase = 'cursor-default border-transparent bg-okbg text-ok';
                      estadoTxt = 'Tu reserva';
                    } else if (ocupada) {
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
                        disabled={b.esPasado || !!ocupada}
                        onClick={() => elegirBloque(b)}
                        aria-pressed={seleccionado}
                        className={`rounded-lg border px-2 py-2 text-center text-sm transition-colors ${clase}`}
                      >
                        <span className="block font-bold">{hh(b.inicio)}</span>
                        <span className="block text-xs">{estadoTxt}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="mt-4 flex flex-wrap items-end gap-4">
                  <div>
                    <label htmlFor="duracion" className="etiqueta">
                      Duración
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

                <p className="mt-3 rounded-lg bg-brandbg px-3 py-2 text-sm text-brand-deep">
                  Respeta el horario de cierre ({fechaTexto(fecha)}:{' '}
                  {new Date(fecha).getDay() === 5 ? '17:00' : '18:00'}) y retírate puntualmente.
                </p>
              </>
            )}

            <div className="mt-5 flex justify-end">
              <button type="button" className="btn" onClick={continuar} disabled={!seleccionValida}>
                Continuar
              </button>
            </div>
          </section>
        </div>
      )}

      {paso === 2 && (
        <form action={action} className="space-y-5 aparecer" aria-describedby={estado.error ? 'error-reserva' : undefined}>
          <section className="panel">
            <h2 className="mb-3">3. Confirma tus datos</h2>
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

          <section className="panel">
            <h2 className="mb-1">Resumen de la reserva</h2>
            {espacio && inicio && finDate && (
              <p className="mb-3 text-sm text-mute">
                <b className="text-ink">{espacio.nombre}</b> · {espacio.piso} ·{' '}
                {fechaTexto(fecha)} · {hh(inicio)} a {hh(finDate)} ({duracionMin >= 60 ? `${duracionMin / 60} h` : `${duracionMin} min`})
                {requiereRevision ? ' · pendiente de aprobación' : ''}
              </p>
            )}
            {inicio && !requiereArchivo && <div className="rounded-lg border border-alertline bg-alertbg p-3 text-sm text-alert"><b>Descuento de horas</b><br />Esta reserva usará {(duracionMin / 60).toFixed(1)} h de tu cupo semanal de {limiteSemanal} h. Después de reservar te quedarán {Math.max(0, saldoSemanal - duracionMin / 60).toFixed(1)} h. La reserva queda descontada al confirmarla.</div>}
            {superaSaldoSemanal && <p role="alert" className="text-sm text-bad">La duración elegida supera tu saldo semanal. Elige un bloque más corto.</p>}

            {requiereArchivo && (
              <div className="mb-4 space-y-2 rounded-lg border border-edge p-3">
                <label htmlFor="archivo" className="etiqueta">Archivo para revisión *</label>
                <input id="archivo" name="archivo" type="file" required className="input"
                  onChange={(evento) => {
                    const campo = evento.currentTarget;
                    campo.setCustomValidity((campo.files?.[0]?.size ?? 0) > 4 * 1024 * 1024
                      ? 'El archivo puede pesar hasta 4 MB.' : '');
                    if (!campo.validity.valid && campo.files?.length) campo.reportValidity();
                  }}
                />
                <p className="text-sm text-mute">Máximo 4 MB. Si el Hub aprueba el archivo, descontará el tiempo estimado de la semana del bloque. Si lo rechaza, conservarás tus horas.</p>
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
          <input type="hidden" name="inicio" value={inicio ?? ''} />
          <input type="hidden" name="fin" value={finDate?.toISOString() ?? ''} />

          <div className="flex flex-wrap justify-between gap-3">
            <button type="button" className="btn btn-sec" onClick={() => setPaso(1)}>
              Volver
            </button>
            <button type="submit" className="btn" disabled={pendiente || !todasAceptadas || superaSaldoSemanal}>
              {pendiente ? 'Enviando…' : requiereRevision ? 'Enviar a revisión' : 'Reservar'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
