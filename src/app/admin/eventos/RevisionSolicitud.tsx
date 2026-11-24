'use client';

import { useActionState } from 'react';
import { revisarSolicitudEvento, type EstadoAdmin } from '@/app/admin/actions';
const inicial: EstadoAdmin = {};
export function RevisionSolicitud({ id }: { id: number }) {
  const [estado, action, pendiente] = useActionState(revisarSolicitudEvento, inicial);
  return <form action={action} className="flex flex-wrap items-center gap-2">
    <input type="hidden" name="id" value={id} />
    <button className="btn px-3 py-1 text-xs" name="aprobar" value="true" disabled={pendiente}>Aprobar y bloquear espacio</button>
    <button className="btn btn-sec px-3 py-1 text-xs" name="aprobar" value="false" disabled={pendiente}>Rechazar</button>
    {estado.error && <p role="alert" className="w-full text-xs text-bad">{estado.error}</p>}{estado.ok && <p role="status" className="w-full text-xs text-ok">{estado.ok}</p>}
  </form>;
}
