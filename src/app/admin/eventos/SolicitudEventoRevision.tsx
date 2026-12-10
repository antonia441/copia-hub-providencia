'use client';

import { useActionState } from 'react';
import {
  revisarSolicitudEvento,
  type EstadoEventoAdmin,
} from './actions';

const inicial: EstadoEventoAdmin = {};

export function SolicitudEventoRevision({ id }: { id: number }) {
  const [estado, action, pendiente] = useActionState(revisarSolicitudEvento, inicial);

  return (
    <form action={action} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="id" value={id} />
      {estado.error && <p role="alert" className="text-xs text-bad">{estado.error}</p>}
      {estado.ok && <p role="status" className="text-xs text-ok">{estado.ok}</p>}
      <button
        type="submit"
        name="decision"
        value="rechazar"
        className="btn btn-sec px-3 py-1 text-xs"
        disabled={pendiente}
      >
        Rechazar
      </button>
      <button
        type="submit"
        name="decision"
        value="aprobar"
        className="btn px-3 py-1 text-xs"
        disabled={pendiente}
      >
        {pendiente ? 'Revisando…' : 'Aprobar'}
      </button>
    </form>
  );
}
