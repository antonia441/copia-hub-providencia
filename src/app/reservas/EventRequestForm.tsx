'use client';

import { useActionState } from 'react';
import { solicitarEvento, type EstadoSolicitudEvento } from './event-request-actions';

const inicial: EstadoSolicitudEvento = {};

export function EventRequestForm({
  spaceId,
  onBack,
}: {
  spaceId: number;
  onBack: () => void;
}) {
  const [estado, action, pendiente] = useActionState(solicitarEvento, inicial);

  return (
    <form action={action} className="surface-raised aparecer space-y-5 p-5 sm:p-6">
      <input type="hidden" name="space_id" value={spaceId} />
      <div>
        <p className="eyebrow">Solicitud de evento</p>
        <h2 className="mt-2">Cuéntanos qué necesitas</h2>
        <p className="mt-2 text-sm text-mute">
          El Hub revisará disponibilidad, capacidad y requisitos antes de aprobar.
        </p>
      </div>

      {estado.error && (
        <p role="alert" className="rounded-control bg-badbg px-3 py-2 text-sm text-bad">
          {estado.error}
        </p>
      )}
      {estado.ok && (
        <p role="status" className="rounded-control bg-okbg px-3 py-2 text-sm text-ok">
          {estado.ok}
        </p>
      )}

      <div>
        <label htmlFor="titulo" className="etiqueta">Nombre del evento *</label>
        <input id="titulo" name="titulo" minLength={3} required className="input" />
      </div>
      <div>
        <label htmlFor="descripcion" className="etiqueta">Descripción *</label>
        <textarea
          id="descripcion"
          name="descripcion"
          rows={4}
          minLength={10}
          required
          className="input"
          placeholder="Objetivo, formato, necesidades técnicas y otros detalles"
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label htmlFor="asistentes" className="etiqueta">Número de invitados *</label>
          <input
            id="asistentes"
            name="asistentes"
            type="number"
            min={1}
            max={40}
            required
            className="input"
          />
        </div>
        <div>
          <label htmlFor="fecha_inicio" className="etiqueta">Fecha de inicio *</label>
          <input id="fecha_inicio" name="fecha_inicio" type="date" required className="input" />
        </div>
        <div>
          <label htmlFor="hora_inicio" className="etiqueta">Hora de inicio *</label>
          <input id="hora_inicio" name="hora_inicio" type="time" required className="input" />
        </div>
        <div>
          <label htmlFor="hora_fin" className="etiqueta">Hora de término *</label>
          <input id="hora_fin" name="hora_fin" type="time" required className="input" />
        </div>
      </div>

      <div className="flex flex-wrap justify-between gap-3 border-t border-line pt-5">
        <button type="button" className="btn btn-sec" onClick={onBack}>
          Volver
        </button>
        <button type="submit" className="btn" disabled={pendiente}>
          {pendiente ? 'Enviando…' : 'Enviar solicitud'}
        </button>
      </div>
    </form>
  );
}
