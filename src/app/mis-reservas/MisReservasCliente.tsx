'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ETIQUETAS_ESTADO, type EstadoReserva } from '@/lib/constantes';
import { fechaHoraTexto, hh } from '@/lib/tiempo';
import type { ReservaConEspacio } from '@/lib/reservas';
import {
  cancelarReserva,
  hacerCheckout,
  hacerCheckin,
  type EstadoAccion,
} from '@/app/reservas/actions';

function useAccion(
  accion: (prev: EstadoAccion, formData: FormData) => Promise<EstadoAccion>,
) {
  const router = useRouter();
  const [pendiente, setPendiente] = useState(false);
  const [error, setError] = useState('');
  const [exito, setExito] = useState('');

  async function ejecutar(id: number) {
    setPendiente(true);
    setError('');
    setExito('');
    const fd = new FormData();
    fd.append('id', String(id));
    const res = await accion({}, fd);
    if (res?.error) setError(res.error);
    else setExito('Listo.');
    setPendiente(false);
    router.refresh();
  }

  return { ejecutar, pendiente, error, exito };
}

function CuentaRegresiva({ plazo, timeoutSegundos }: { plazo: string; timeoutSegundos: number }) {
  const [ahora, setAhora] = useState<number | null>(null);

  useEffect(() => {
    setAhora(Date.now());
    const t = setInterval(() => setAhora(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  if (ahora === null) return <span className="text-sm text-alert">…</span>;
  const restante = new Date(plazo).getTime() - ahora;
  if (restante <= 0) {
    return <span className="font-bold text-alert">Expiró</span>;
  }
  const h = Math.floor(restante / 3600000);
  if (h >= 1) {
    return (
      <span className="text-sm text-alert">
        Check-in hasta las {hh(plazo)} ({h} h {Math.floor((restante % 3600000) / 60000)} min)
      </span>
    );
  }
  const m = Math.floor(restante / 60000);
  const s = Math.floor((restante % 60000) / 1000);
  const total = timeoutSegundos * 1000;
  const pct = Math.max(0, Math.min(100, (restante / total) * 100));
  return (
    <span className="block">
      <span className="text-sm font-bold text-alert">
        Check-in: {String(m).padStart(2, '0')}:{String(s).padStart(2, '0')}
      </span>
      <span className="mt-1 block h-1.5 w-48 max-w-full overflow-hidden rounded bg-line">
        <span
          className="block h-full rounded bg-alert"
          style={{ width: `${pct}%`, transition: 'width 1s linear' }}
        />
      </span>
    </span>
  );
}

function TarjetaReserva({
  reserva,
  timeoutSegundos,
}: {
  reserva: ReservaConEspacio;
  timeoutSegundos: number;
}) {
  const checkin = useAccion(hacerCheckin);
  const checkout = useAccion(hacerCheckout);
  const cancelar = useAccion(cancelarReserva);
  const estado = reserva.estado as EstadoReserva;
  const [ahora, setAhora] = useState(Date.now());

  useEffect(() => {
    const temporizador = setInterval(() => setAhora(Date.now()), 30_000);
    return () => clearInterval(temporizador);
  }, []);

  const mensajes = [checkin.error, checkout.error, cancelar.error].filter(Boolean) as string[];
  const inicio = new Date(reserva.inicio).getTime();
  const plazoCheckin = inicio + timeoutSegundos * 1000;
  const checkinDisponible =
    ahora >= inicio - 15 * 60 * 1000 && ahora <= plazoCheckin;

  return (
    <article className="card space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg">
            {reserva.spaces?.nombre ?? 'Espacio'} ·{' '}
            <span className="text-mute">{reserva.spaces?.piso}</span>
          </h2>
          <p className="text-sm text-mute">
            {fechaHoraTexto(reserva.inicio)} a {hh(reserva.fin)} · {reserva.rut}
          </p>
        </div>
        <span className={`tag t-${estado}`}>{ETIQUETAS_ESTADO[estado]}</span>
      </div>

      {reserva.archivo_nombre && (
        <p className="break-words text-sm text-mute">
          Archivo: {reserva.archivo_nombre}.{' '}
          {estado === 'pendiente_aprobacion' && 'En revisión. Aún no se han descontado horas.'}
          {estado === 'rechazada' && 'La solicitud fue rechazada. Conservas tu saldo.'}
          {reserva.minutos_aprobados != null && ['confirmada', 'checkin', 'en_uso', 'finalizada', 'checkout_automatico'].includes(estado)
            && `Tiempo aprobado y descontado: ${reserva.minutos_aprobados} min.`}
        </p>
      )}

      {reserva.retiro_inicio && reserva.retiro_fin && (
        <p className="rounded-control bg-okbg px-3 py-2 text-sm text-ok">
          Retiro habilitado: {fechaHoraTexto(reserva.retiro_inicio)} a{' '}
          {hh(reserva.retiro_fin)}
        </p>
      )}

      {reserva.estado === 'rechazada' && reserva.motivo_revision && (
        <p className="rounded-control bg-badbg px-3 py-2 text-sm text-bad">
          Motivo: {reserva.motivo_revision}
        </p>
      )}

      {estado === 'confirmada' && (
        <CuentaRegresiva
          plazo={new Date(new Date(reserva.inicio).getTime() + timeoutSegundos * 1000).toISOString()}
          timeoutSegundos={timeoutSegundos}
        />
      )}

      {estado === 'confirmada' && !checkinDisponible && (
        <p className="text-sm text-mute">
          El check-in se habilita 15 minutos antes de la hora reservada.
        </p>
      )}

      {mensajes.length > 0 && (
        <p role="alert" className="rounded-lg bg-badbg px-3 py-2 text-sm text-bad">
          {mensajes.join(' ')}
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        {estado === 'confirmada' && (
          <>
            <button
              type="button"
              className="btn"
              disabled={checkin.pendiente || !checkinDisponible}
              onClick={() => checkin.ejecutar(reserva.id)}
            >
              Hacer check-in
            </button>
            <button
              type="button"
              className="btn btn-sec"
              disabled={cancelar.pendiente}
              onClick={() => {
                if (window.confirm('¿Cancelar esta reserva? El bloque quedará libre.')) {
                  cancelar.ejecutar(reserva.id);
                }
              }}
            >
              Cancelar
            </button>
          </>
        )}
        {estado === 'checkin' && (
          <button
            type="button"
            className="btn"
            disabled={checkout.pendiente}
            onClick={() => checkout.ejecutar(reserva.id)}
          >
            Hacer check-out
          </button>
        )}
        {(estado === 'expirada' || estado === 'cancelada' || estado === 'finalizada') && (
          <Link href="/reservas" className="btn btn-sec">
            Reservar otro bloque
          </Link>
        )}
      </div>
    </article>
  );
}

export function MisReservasCliente({
  reservas,
  timeoutSegundos,
}: {
  reservas: ReservaConEspacio[];
  timeoutSegundos: number;
}) {
  if (reservas.length === 0) {
    return (
      <div className="card text-center">
        <p className="text-mute">Aún no tienes reservas.</p>
        <Link href="/reservas" className="btn mt-3">
          Reservar un espacio
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {reservas.map((r) => (
        <TarjetaReserva key={r.id} reserva={r} timeoutSegundos={timeoutSegundos} />
      ))}
    </div>
  );
}
