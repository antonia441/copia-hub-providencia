'use client';

import { useActionState } from 'react';
import Link from 'next/link';
import { fijarNuevaClave } from './actions';
import type { EstadoForm } from '@/app/auth/actions';

const inicial: EstadoForm = {};

export function NuevaClaveForm({ modoLibre }: { modoLibre: boolean }) {
  const [estado, action, pendiente] = useActionState(fijarNuevaClave, inicial);
  return (
    <form action={action} className="card space-y-4">
      {estado.error && (
        <p role="alert" className="rounded-lg bg-badbg px-3 py-2 text-sm text-bad">{estado.error}</p>
      )}
      <input type="hidden" name="modo_libre" value={modoLibre ? '1' : '0'} />

      {!modoLibre && (
        <div>
          <label htmlFor="actual" className="etiqueta">Contraseña actual</label>
          <input id="actual" name="actual" type="password" autoComplete="current-password" className="input" />
        </div>
      )}
      <div>
        <label htmlFor="nueva" className="etiqueta">Nueva contraseña</label>
        <input id="nueva" name="nueva" type="password" autoComplete="new-password" className="input" minLength={8} />
      </div>
      <div>
        <label htmlFor="confirmar" className="etiqueta">Repite la nueva contraseña</label>
        <input id="confirmar" name="confirmar" type="password" autoComplete="new-password" className="input" minLength={8} />
      </div>
      <button type="submit" className="btn w-full" disabled={pendiente}>
        {pendiente ? 'Guardando…' : 'Guardar nueva contraseña'}
      </button>
      <p className="text-center text-sm text-mute">
        <Link href="/login" className="font-semibold text-brand-deep underline">Cancelar</Link>
      </p>
    </form>
  );
}
