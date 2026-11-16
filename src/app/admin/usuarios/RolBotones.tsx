'use client';

import { useActionState } from 'react';
import { actualizarRol, type EstadoAdmin } from '@/app/admin/actions';

const inicial: EstadoAdmin = {};

function BotonRol({
  id,
  rolDestino,
  texto,
  confirmar,
}: {
  id: string;
  rolDestino: 'user' | 'admin';
  texto: string;
  confirmar: string;
}) {
  const [estado, formAction, pendiente] = useActionState(actualizarRol, inicial);
  return (
    <form
      action={formAction}
      onSubmit={(e) => {
        if (!window.confirm(confirmar)) e.preventDefault();
      }}
      className="space-y-1"
    >
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="rol" value={rolDestino} />
      <button type="submit" className="btn btn-sec px-3 py-1 text-xs" disabled={pendiente}>
        {texto}
      </button>
      {estado.error && <p className="text-xs text-bad">{estado.error}</p>}
      {estado.ok && <p className="text-xs text-ok">{estado.ok}</p>}
    </form>
  );
}

export function RolBotones({ id, rol, esActual }: { id: string; rol: string; esActual: boolean }) {
  if (esActual) return <span className="tag t-checkin">Tú</span>;
  if (rol === 'admin') {
    return (
      <BotonRol
        id={id}
        rolDestino="user"
        texto="Quitar administración"
        confirmar="¿Quitar el rol de administrador a este usuario?"
      />
    );
  }
  return (
    <BotonRol
      id={id}
      rolDestino="admin"
      texto="Hacer administrador"
      confirmar="¿Dar rol de administrador a este usuario? Solo puede revertirlo otro administrador."
    />
  );
}
