'use client';

import { useActionState } from 'react';
import { actualizarPermisosUsuario, type EstadoAdmin } from '@/app/admin/actions';

const inicial: EstadoAdmin = {};
type Datos = { residente?: boolean; residente_space_id?: number | null; residente_desde?: string | null; residente_hasta?: string | null; limite_horas_semanal?: number | null; limite_horas_mensual?: number | null };

export function PermisosUsuario({ id, datos, espacios }: { id: string; datos: Datos; espacios: { id: number; nombre: string }[] }) {
  const [estado, action, pendiente] = useActionState(actualizarPermisosUsuario, inicial);
  return <details className="mt-2 min-w-64">
    <summary className="cursor-pointer text-xs font-semibold text-brand-deep">Residencia y topes</summary>
    <form action={action} className="mt-2 space-y-2 rounded-lg border border-edge p-2">
      <input type="hidden" name="id" value={id} />
      <label className="flex items-center gap-2 text-xs"><input type="checkbox" name="residente" value="true" defaultChecked={datos.residente} /> Habilitar residente temporal</label>
      <select className="input text-xs" name="residente_space_id" defaultValue={datos.residente_space_id ?? ''}>
        <option value="">Espacio asignado</option>{espacios.map((e) => <option key={e.id} value={e.id}>{e.nombre}</option>)}
      </select>
      <div className="grid grid-cols-2 gap-1"><input className="input text-xs" aria-label="Desde" name="residente_desde" type="date" defaultValue={datos.residente_desde ?? ''} /><input className="input text-xs" aria-label="Hasta" name="residente_hasta" type="date" defaultValue={datos.residente_hasta ?? ''} /></div>
      <label className="block text-xs">Máx. horas por semana<input className="input mt-1 text-xs" name="limite_horas_semanal" type="number" min="0" step="0.5" placeholder="Sin límite" defaultValue={datos.limite_horas_semanal ?? ''} /></label>
      <label className="block text-xs">Máx. horas por mes<input className="input mt-1 text-xs" name="limite_horas_mensual" type="number" min="0" step="0.5" placeholder="Sin límite" defaultValue={datos.limite_horas_mensual ?? ''} /></label>
      <button className="btn px-3 py-1 text-xs" disabled={pendiente}>{pendiente ? 'Guardando…' : 'Guardar'}</button>
      {estado.error && <p role="alert" className="text-xs text-bad">{estado.error}</p>}{estado.ok && <p role="status" className="text-xs text-ok">{estado.ok}</p>}
    </form>
  </details>;
}
