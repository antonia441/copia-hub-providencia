'use client';

import { useActionState } from 'react';
import { crearEvento, type EstadoEventoAdmin } from './actions';

const inicial: EstadoEventoAdmin = {};

export function EventoForm({ espacios }: { espacios: { id: number; nombre: string }[] }) {
  const [estado, accion, pendiente] = useActionState(crearEvento, inicial);

  return (
    <form action={accion} className="card grid gap-4 sm:grid-cols-2">
      <h2 className="sm:col-span-2">Programar evento</h2>
      {estado.error && (
        <p role="alert" className="rounded-lg bg-badbg px-3 py-2 text-sm text-bad sm:col-span-2">{estado.error}</p>
      )}
      {estado.ok && (
        <p role="status" className="rounded-lg bg-okbg px-3 py-2 text-sm text-ok sm:col-span-2">{estado.ok}</p>
      )}

      <div className="sm:col-span-2">
        <label htmlFor="titulo" className="etiqueta">Título *</label>
        <input id="titulo" name="titulo" className="input" required minLength={3} />
      </div>
      <div className="sm:col-span-2">
        <label htmlFor="descripcion" className="etiqueta">Descripción</label>
        <textarea id="descripcion" name="descripcion" rows={3} className="input" />
      </div>
      <div>
        <label htmlFor="inicio" className="etiqueta">Inicio (hora de Chile) *</label>
        <input id="inicio" name="inicio" type="datetime-local" className="input" required />
      </div>
      <div>
        <label htmlFor="fin" className="etiqueta">Término (hora de Chile) *</label>
        <input id="fin" name="fin" type="datetime-local" className="input" required />
      </div>
      <div>
        <label htmlFor="space_id" className="etiqueta">Espacio</label>
        <select id="space_id" name="space_id" className="input" defaultValue="">
          <option value="">Sin espacio asignado</option>
          {espacios.map((e) => (
            <option key={e.id} value={e.id}>{e.nombre}</option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="cupo" className="etiqueta">Cupo máximo *</label>
        <input id="cupo" name="cupo" type="number" min={1} defaultValue={20} className="input" required />
      </div>

      <div className="sm:col-span-2">
        <button type="submit" className="btn" disabled={pendiente}>
          {pendiente ? 'Guardando…' : 'Publicar evento'}
        </button>
      </div>
    </form>
  );
}
