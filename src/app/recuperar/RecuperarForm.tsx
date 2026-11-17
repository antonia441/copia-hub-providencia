'use client';

import { useActionState } from 'react';
import Link from 'next/link';
import { restablecerPassword, type EstadoForm } from '@/app/auth/actions';

const inicial: EstadoForm = {};

export function RecuperarForm() {
  const [estado, action, pendiente] = useActionState(restablecerPassword, inicial);
  return (
    <form action={action} className="card space-y-4">
      {estado.error && (
        <p role="alert" className="rounded-lg bg-badbg px-3 py-2 text-sm text-bad">{estado.error}</p>
      )}
      {estado.aviso && (
        <p role="status" className="rounded-lg bg-okbg px-3 py-2 text-sm text-ok">{estado.aviso}</p>
      )}
      <div>
        <label htmlFor="correo" className="etiqueta">Correo electrónico</label>
        <input id="correo" name="correo" type="email" autoComplete="email" className="input" placeholder="nombre@correo.cl" />
      </div>
      <button type="submit" className="btn w-full" disabled={pendiente}>
        {pendiente ? 'Enviando…' : 'Enviar enlace'}
      </button>
      <p className="text-center text-sm text-mute">
        <Link href="/login" className="font-semibold text-brand-deep underline">Volver a iniciar sesión</Link>
      </p>
    </form>
  );
}
