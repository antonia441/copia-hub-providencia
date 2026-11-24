'use client';

import { useActionState } from 'react';
import { actualizarEventoAdmin, type EstadoEventoAdmin } from './actions';

const inicial: EstadoEventoAdmin = {};
type EventoEditable = { id: number; titulo: string; descripcion: string | null; inicio: string; fin: string; cupo: number; space_id: number | null };
function localInput(value: string) {
  const date = new Date(value);
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Santiago', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(date);
  const get = (name: string) => parts.find((p) => p.type === name)?.value ?? '';
  return `${get('year')}-${get('month')}-${get('day')}T${get('hour')}:${get('minute')}`;
}

export function EditarEventoForm({ evento, espacios }: { evento: EventoEditable; espacios: { id: number; nombre: string }[] }) {
  const [estado, action, pendiente] = useActionState(actualizarEventoAdmin, inicial);
  return <details className="mt-2">
    <summary className="cursor-pointer text-sm font-semibold text-brand-deep">Editar evento</summary>
    <form action={action} className="mt-3 grid gap-3 rounded-xl border border-edge bg-base p-3 sm:grid-cols-2">
      <input type="hidden" name="id" value={evento.id} />
      <label className="text-sm sm:col-span-2">Título<input className="input mt-1" name="titulo" defaultValue={evento.titulo} required minLength={3} /></label>
      <label className="text-sm sm:col-span-2">Descripción<textarea className="input mt-1" name="descripcion" defaultValue={evento.descripcion ?? ''} rows={2} /></label>
      <label className="text-sm">Inicio<input className="input mt-1" name="inicio" type="datetime-local" defaultValue={localInput(evento.inicio)} required /></label>
      <label className="text-sm">Término<input className="input mt-1" name="fin" type="datetime-local" defaultValue={localInput(evento.fin)} required /></label>
      <label className="text-sm">Espacio<select className="input mt-1" name="space_id" defaultValue={evento.space_id ?? ''}><option value="">Sin espacio asignado</option>{espacios.map((e) => <option key={e.id} value={e.id}>{e.nombre}</option>)}</select></label>
      <label className="text-sm">Cupo<input className="input mt-1" type="number" name="cupo" min={1} defaultValue={evento.cupo} required /></label>
      {estado.error && <p role="alert" className="text-sm text-bad sm:col-span-2">{estado.error}</p>}{estado.ok && <p role="status" className="text-sm text-ok sm:col-span-2">{estado.ok}</p>}
      <button className="btn sm:col-span-2 sm:justify-self-start" disabled={pendiente}>{pendiente ? 'Guardando…' : 'Guardar cambios'}</button>
    </form>
  </details>;
}
