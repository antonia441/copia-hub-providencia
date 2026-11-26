'use client';

import { useActionState } from 'react';
import { revisarReserva, type EstadoAdmin } from '@/app/admin/actions';

const inicial: EstadoAdmin = {};

export function RevisionReservaForm({ id, tieneArchivo }: { id: number; tieneArchivo: boolean }) {
  const [estado, accion, pendiente] = useActionState(revisarReserva, inicial);
  return (
    <form action={accion} className="space-y-3">
      <input type="hidden" name="id" value={id} />
      {tieneArchivo && (
        <label className="block max-w-sm text-sm">
          Tiempo estimado de impresión o trabajo (minutos)
          <input name="minutos" type="number" min={1} max={10080} required className="input mt-1" />
          <span className="mt-1 block text-mute">Por ejemplo, 90 minutos equivalen a 1 h 30 min. Al aprobar se descuenta este tiempo del cupo de la semana del bloque.</span>
        </label>
      )}
      <label className="block max-w-sm text-sm">
        Motivo del rechazo (opcional, para el registro interno)
        <input name="motivo" maxLength={500} className="input mt-1" />
      </label>
      <div className="flex flex-wrap gap-2">
        <button className="btn" name="decision" value="aprobar" disabled={pendiente}>Aprobar reserva</button>
        <button className="btn btn-sec" name="decision" value="rechazar" formNoValidate disabled={pendiente}>Rechazar reserva</button>
      </div>
      {estado.error && <p className="text-bad" role="alert">{estado.error}</p>}
    </form>
  );
}
