import { requireUser } from '@/lib/auth';
import { PerfilForm } from './PerfilForm';
import { CambiarPasswordForm } from './CambiarPasswordForm';

export const metadata = { title: 'Mi perfil · Hub Providencia' };

export default async function PerfilPage() {
  const { perfil } = await requireUser();

  return (
    <div className="mx-auto max-w-3xl space-y-6 py-4">
      <div className="panel">
        <h1>Mi perfil</h1>
        <p className="mt-1 text-mute">
          Estos datos se precargan en cada reserva y quedan copiados en ella como evidencia.
        </p>
        <p className="mt-2 text-sm">
          Rol:{' '}
          <span className={`tag ${perfil.role === 'admin' ? 't-checkin' : 't-pendiente'}`}>
            {perfil.role === 'admin' ? 'Administración' : 'Usuario'}
          </span>{' '}
          <span className="text-xs text-mute">
            El rol solo puede cambiarlo otro administrador.
          </span>
        </p>
      </div>

      <section className="card aparecer">
        <h2 className="mb-4">Datos del formulario del Hub</h2>
        <PerfilForm valores={JSON.parse(JSON.stringify(perfil))} />
      </section>

      <section className="card">
        <h2 className="mb-3">Cambiar contraseña</h2>
        <CambiarPasswordForm />
      </section>
    </div>
  );
}
