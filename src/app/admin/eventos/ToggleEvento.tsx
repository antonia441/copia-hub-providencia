'use client';

import { useActionState } from 'react';
import { alternarEvento, type EstadoEventoAdmin } from './actions';

const inicial: EstadoEventoAdmin = {};

export function ToggleEvento({ id, activo }: { id: number; activo: boolean }) {
  const [estado, accion, pendiente] = useActionState(alternarEvento, inicial);
  return (
    <form action={accion} className="space-y-1">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="activo" value={String(!activo)} />
      <button type="submit" className={`btn px-3 py-1 text-xs ${activo ? 'btn-sec' : ''}`} disabled={pendiente}>
        {activo ? 'Ocultar' : 'Publicar'}
      </button>
      {estado.error && <p className="text-xs text-bad">{estado.error}</p>}
    </form>
  );
}
