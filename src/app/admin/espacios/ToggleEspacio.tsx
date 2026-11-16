'use client';

import { useActionState } from 'react';
import { alternarActivo, type EstadoAdmin } from '@/app/admin/actions';

const inicial: EstadoAdmin = {};

export function ToggleEspacio({ id, activo }: { id: number; activo: boolean }) {
  const [estado, formAction, pendiente] = useActionState(alternarActivo, inicial);
  return (
    <form action={formAction}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="activo" value={String(!activo)} />
      <button
        type="submit"
        className={`btn px-3 py-1 text-xs ${activo ? 'btn-sec' : ''}`}
        disabled={pendiente}
      >
        {activo ? 'Desactivar' : 'Activar'}
      </button>
      {estado.error && <p className="mt-1 text-xs text-bad">{estado.error}</p>}
      {estado.ok && <p className="mt-1 text-xs text-ok">{estado.ok}</p>}
    </form>
  );
}
