'use client';

import { useActionState } from 'react';
import { desinscribirse, inscribirse, type EstadoEvento } from './actions';

const inicial: EstadoEvento = {};

export function InscripcionBoton({
  eventoId,
  yaInscrito,
  lleno,
}: {
  eventoId: number;
  yaInscrito: boolean;
  lleno: boolean;
}) {
  const [estado, accion, pendiente] = useActionState(
    yaInscrito ? desinscribirse : inscribirse,
    inicial,
  );

  return (
    <form action={accion} className="space-y-2">
      <input type="hidden" name="evento_id" value={eventoId} />
      <button
        type="submit"
        className={yaInscrito ? 'btn btn-sec' : 'btn'}
        disabled={pendiente || (!yaInscrito && lleno)}
      >
        {pendiente
          ? 'Procesando…'
          : yaInscrito
            ? 'Cancelar mi inscripción'
            : lleno
              ? 'Sin cupos'
              : 'Inscribirme'}
      </button>
      {estado.error && <p role="alert" className="text-sm text-bad">{estado.error}</p>}
      {estado.ok && <p role="status" className="text-sm text-ok">{estado.ok}</p>}
    </form>
  );
}
