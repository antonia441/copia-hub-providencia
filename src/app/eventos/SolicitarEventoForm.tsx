'use client';

import { useActionState } from 'react';
import { solicitarEvento, type EstadoEvento } from './actions';

const inicial: EstadoEvento = {};
export function SolicitarEventoForm({ espacios }: { espacios: { id: number; nombre: string }[] }) {
  const [estado, action, pendiente] = useActionState(solicitarEvento, inicial);
  return <details className="card">
    <summary className="cursor-pointer font-semibold text-brand-deep">Solicitar un evento o actividad</summary>
    <form action={action} className="mt-4 grid gap-3 sm:grid-cols-2">
      <input name="titulo" className="input" placeholder="Nombre de la actividad" required minLength={3} />
      <input name="cupo" className="input" type="number" min={1} placeholder="Cantidad de asistentes" required />
      <textarea name="descripcion" className="input sm:col-span-2" rows={2} placeholder="Descripción" />
      <textarea name="asistentes" className="input sm:col-span-2" rows={3} placeholder="Lista de asistentes esperados (uno por línea)" required />
      <label className="text-sm">Inicio<input name="inicio" type="datetime-local" className="input mt-1" required /></label>
      <label className="text-sm">Término<input name="fin" type="datetime-local" className="input mt-1" required /></label>
      <label className="text-sm sm:col-span-2">Espacio solicitado<select name="space_id" className="input mt-1" defaultValue=""><option value="">Sin espacio específico</option>{espacios.map((e) => <option key={e.id} value={e.id}>{e.nombre}</option>)}</select></label>
      {estado.error && <p role="alert" className="text-sm text-bad sm:col-span-2">{estado.error}</p>}{estado.ok && <p role="status" className="text-sm text-ok sm:col-span-2">{estado.ok}</p>}
      <button className="btn sm:col-span-2 sm:justify-self-start" disabled={pendiente}>{pendiente ? 'Enviando…' : 'Enviar a revisión'}</button>
    </form>
  </details>;
}
