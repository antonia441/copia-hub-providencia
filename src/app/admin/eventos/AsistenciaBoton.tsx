'use client';

import { useActionState } from 'react';
import { marcarAsistenciaEvento, type EstadoAdmin } from '@/app/admin/actions';
const inicial: EstadoAdmin = {};
export function AsistenciaBoton({ id, asistio }: { id: number; asistio: boolean }) {
  const [estado, action, pendiente] = useActionState(marcarAsistenciaEvento, inicial);
  return <form action={action} className="flex items-center gap-2">
    <input type="hidden" name="id" value={id} /><input type="hidden" name="asistio" value={String(!asistio)} />
    <button className="btn btn-sec px-2 py-1 text-xs" disabled={pendiente}>{asistio ? 'Llegó ✓' : 'Registrar llegada'}</button>
    {estado.error && <span className="text-xs text-bad">{estado.error}</span>}
  </form>;
}
