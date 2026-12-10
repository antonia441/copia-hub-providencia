interface ReservationProgressProps {
  paso: 1 | 2 | 3;
}

const pasos = [
  { numero: 1, etiqueta: 'Espacio' },
  { numero: 2, etiqueta: 'Fecha y horario' },
  { numero: 3, etiqueta: 'Confirmar reserva' },
];

export function ReservationProgress({ paso }: ReservationProgressProps) {
  return (
    <ol
      className="grid gap-2 rounded-card border border-edge bg-surface p-2 sm:grid-cols-3"
      aria-label="Progreso de la reserva"
    >
      {pasos.map((item) => {
        const activo = item.numero === paso;
        const completado = item.numero < paso;
        return (
          <li
            key={item.numero}
            aria-current={activo ? 'step' : undefined}
            className={`flex items-center gap-2 rounded-control px-3 py-2 text-sm ${
              activo
                ? 'bg-brandbg font-bold text-brand-deep'
                : completado
                  ? 'text-ok'
                  : 'text-mute'
            }`}
          >
            <span
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs ${
                activo
                  ? 'bg-brand-deep text-onbrand'
                  : completado
                    ? 'bg-okbg text-ok'
                    : 'bg-section text-mute'
              }`}
            >
              {completado ? '✓' : item.numero}
            </span>
            <span>{item.etiqueta}</span>
          </li>
        );
      })}
    </ol>
  );
}
