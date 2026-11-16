'use client';

import { useActionState } from 'react';
import {
  cancelarAdmin,
  liberarReserva,
  type EstadoAdmin,
} from '@/app/admin/actions';

const inicial: EstadoAdmin = {};

function Boton({
  accion,
  id,
  texto,
  confirmar,
  className,
}: {
  accion: (prev: EstadoAdmin, formData: FormData) => Promise<EstadoAdmin>;
  id: number;
  texto: string;
  confirmar?: string;
  className: string;
}) {
  const [estado, formAction, pendiente] = useActionState(accion, inicial);
  return (
    <form
      action={formAction}
      onSubmit={(e) => {
        if (confirmar && !window.confirm(confirmar)) e.preventDefault();
      }}
      className="space-y-1"
    >
      <input type="hidden" name="id" value={id} />
      <button type="submit" className={className} disabled={pendiente}>
        {pendiente ? 'Procesando…' : texto}
      </button>
      {estado.error && <p className="text-xs text-bad">{estado.error}</p>}
      {estado.ok && <p className="text-xs text-ok">{estado.ok}</p>}
    </form>
  );
}

export function AccionesReserva({ id, estado }: { id: number; estado: string }) {
  return (
    <div className="flex flex-wrap gap-4">
      {(estado === 'confirmada' || estado === 'checkin') && (
        <Boton
          accion={cancelarAdmin}
          id={id}
          texto="Cancelar reserva"
          confirmar="¿Cancelar esta reserva? El bloque quedará libre."
          className="btn btn-danger"
        />
      )}
      {estado === 'confirmada' && (
        <Boton
          accion={liberarReserva}
          id={id}
          texto="Liberar bloque"
          confirmar="¿Marcar como expirada y liberar el bloque?"
          className="btn btn-sec"
        />
      )}
    </div>
  );
}
