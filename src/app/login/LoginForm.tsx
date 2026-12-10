'use client';

import { useActionState } from 'react';
import Link from 'next/link';
import { login, type EstadoForm } from '@/app/auth/actions';

const inicial: EstadoForm = {};

export function LoginForm({ administracion = false }: { administracion?: boolean }) {
  const [estado, action, pendiente] = useActionState(login, inicial);

  return (
    <form action={action} className="card aparecer w-full max-w-md space-y-4">
      {estado.error && (
        <p role="alert" className="rounded-lg bg-badbg px-3 py-2 text-sm text-bad">
          {estado.error}
        </p>
      )}
      {estado.aviso && (
        <p role="status" className="rounded-lg bg-okbg px-3 py-2 text-sm text-ok">
          {estado.aviso}
        </p>
      )}

      <div>
        <label htmlFor="correo" className="etiqueta">
          Correo electrónico
        </label>
        <input
          id="correo"
          name="correo"
          type="email"
          autoComplete="email"
          required
          className="input"
          placeholder="nombre@correo.cl"
        />
      </div>

      <div>
        <label htmlFor="password" className="etiqueta">
          Contraseña
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className="input"
        />
      </div>

      <input type="hidden" name="administracion" value={administracion ? '1' : '0'} />

      <button type="submit" className="btn w-full" disabled={pendiente}>
        {pendiente ? 'Entrando…' : 'Iniciar sesión'}
      </button>

      <p className="text-center text-sm">
        <Link href="/recuperar" className="font-semibold text-brand-deep underline">
          ¿Olvidaste tu contraseña?
        </Link>
      </p>

      <p className="text-center text-sm text-mute">
        ¿Aún no tienes cuenta?{' '}
        <Link href="/registro" className="font-semibold text-brand-deep underline">
          Regístrate
        </Link>
      </p>
    </form>
  );
}
