'use client';

import { useActionState } from 'react';
import { cambiarPassword } from './actions';
import type { EstadoForm } from '@/app/auth/actions';

const inicial: EstadoForm = {};

export function CambiarPasswordForm() {
  const [estado, action, pendiente] = useActionState(cambiarPassword, inicial);

  return (
    <form action={action} className="space-y-3">
      {estado.error && (
        <p role="alert" className="rounded-lg bg-badbg px-3 py-2 text-sm text-bad">{estado.error}</p>
      )}
      {estado.aviso && (
        <p role="status" className="rounded-lg bg-okbg px-3 py-2 text-sm text-ok">{estado.aviso}</p>
      )}
      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <label htmlFor="actual" className="etiqueta">Contraseña actual</label>
          <input id="actual" name="actual" type="password" autoComplete="current-password" className="input" />
        </div>
        <div>
          <label htmlFor="nueva" className="etiqueta">Nueva contraseña</label>
          <input id="nueva" name="nueva" type="password" autoComplete="new-password" className="input" />
        </div>
        <div>
          <label htmlFor="confirmar-pass" className="etiqueta">Repetir nueva</label>
          <input id="confirmar-pass" name="confirmar" type="password" autoComplete="new-password" className="input" />
        </div>
      </div>
      <button type="submit" className="btn btn-sec" disabled={pendiente}>
        {pendiente ? 'Cambiando…' : 'Cambiar contraseña'}
      </button>
    </form>
  );
}
