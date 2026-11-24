'use client';

import { useActionState } from 'react';
import { actualizarLimiteGlobalSemanal, type EstadoAdmin } from '@/app/admin/actions';
const inicial: EstadoAdmin = {};
export function LimiteGlobalForm({ horas }: { horas: number }) {
  const [estado, action, pendiente] = useActionState(actualizarLimiteGlobalSemanal, inicial);
  return <form action={action} className="card space-y-3">
    <h2>Límite semanal para todas las cuentas</h2>
    <p className="text-sm text-mute">El valor inicial es 15 horas. Un límite individual puede reemplazarlo para una cuenta.</p>
    <div className="flex flex-wrap items-end gap-3">
      <label className="text-sm">Horas por semana<input className="input mt-1 w-40" type="number" name="horas" min="0" max="168" step="0.5" defaultValue={horas} required /></label>
      <button className="btn" disabled={pendiente}>{pendiente ? 'Guardando…' : 'Guardar límite global'}</button>
    </div>
    {estado.error && <p role="alert" className="text-sm text-bad">{estado.error}</p>}{estado.ok && <p role="status" className="text-sm text-ok">{estado.ok}</p>}
  </form>;
}
