import { fechaTexto, hh } from '@/lib/tiempo';

interface ReservationSummaryProps {
  espacio?: string;
  piso?: string | null;
  fecha: string;
  inicio?: string | null;
  fin?: Date | null;
  duracionMin: number;
  requiereRevision: boolean;
  mostrarCupoMensual?: boolean;
  limiteMensual?: number;
  usadoMensual?: number;
}

export function ReservationSummary({
  espacio,
  piso,
  fecha,
  inicio,
  fin,
  duracionMin,
  requiereRevision,
  mostrarCupoMensual = false,
  limiteMensual = 60,
  usadoMensual = 0,
}: ReservationSummaryProps) {
  const duracion =
    duracionMin >= 60
      ? `${duracionMin / 60} h${duracionMin % 60 ? ` ${duracionMin % 60} min` : ''}`
      : `${duracionMin} min`;

  return (
    <aside className="surface-raised h-fit p-5 lg:sticky lg:top-24">
      <p className="eyebrow">Tu selección</p>
      <h2 className="mt-2 text-xl">Resumen</h2>

      <dl className="mt-4 space-y-4 text-sm">
        <div>
          <dt className="text-mute">Espacio</dt>
          <dd className="mt-1 font-semibold">{espacio ?? 'Selecciona un espacio'}</dd>
          {piso && <dd className="text-xs text-mute">{piso}</dd>}
        </div>
        <div>
          <dt className="text-mute">Fecha</dt>
          <dd className="mt-1 font-semibold">{fechaTexto(`${fecha}T12:00:00`)}</dd>
        </div>
        <div>
          <dt className="text-mute">Horario</dt>
          <dd className="mt-1 font-semibold">
            {inicio && fin ? `${hh(inicio)}–${hh(fin)} · ${duracion}` : 'Elige un bloque'}
          </dd>
        </div>
      </dl>

      {mostrarCupoMensual && (
        <div className="mt-5 border-t border-line pt-4">
          <div className="flex items-end justify-between gap-3">
            <div>
              <p className="text-xs text-mute">Cupo mensual usado</p>
              <p className="mt-1 text-2xl font-bold text-brand-deep">
                {Math.min(usadoMensual, limiteMensual).toFixed(1)} h
                <span className="text-sm font-normal text-mute"> / {limiteMensual} h</span>
              </p>
            </div>
            <span className="text-xs font-semibold text-mute">
              {Math.max(0, limiteMensual - usadoMensual).toFixed(1)} h disponibles
            </span>
          </div>
          <div
            className="mt-3 h-2 overflow-hidden rounded-full bg-line"
            role="progressbar"
            aria-label="Uso mensual del laboratorio"
            aria-valuemin={0}
            aria-valuemax={limiteMensual}
            aria-valuenow={Math.min(usadoMensual, limiteMensual)}
          >
            <div
              className="h-full rounded-full bg-brand-deep transition-[width] duration-300"
              style={{ width: `${Math.min(100, (usadoMensual / limiteMensual) * 100)}%` }}
            />
          </div>
          <p className="mt-2 text-xs text-mute">
            El porcentaje muestra el uso mensual del laboratorio.
          </p>
        </div>
      )}

      {requiereRevision && (
        <p className="mt-4 rounded-control bg-alertbg px-3 py-2 text-xs text-alert">
          Este espacio requiere revisión antes de confirmar.
        </p>
      )}
    </aside>
  );
}
