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
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="block text-sm">
            Tiempo estimado (minutos)
            <input name="minutos" type="number" min={1} max={10080} required className="input mt-1" />
          </label>
          <label className="block text-sm">
            Inicio de retiro
            <input name="retiro_inicio" type="datetime-local" required className="input mt-1" />
          </label>
          <label className="block text-sm">
            Fin de retiro
            <input name="retiro_fin" type="datetime-local" required className="input mt-1" />
          </label>
          <p className="text-xs text-mute sm:col-span-3">
            El horario de retiro se mostrará al usuario cuando apruebes la solicitud.
          </p>
        </div>
      )}
      <label className="block max-w-sm text-sm">
        Motivo de aprobación o rechazo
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
