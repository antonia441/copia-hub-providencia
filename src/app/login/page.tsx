import { redirect } from 'next/navigation';
import { getPerfil } from '@/lib/auth';
import { LoginForm } from './LoginForm';

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const { user, perfil } = await getPerfil();
  if (user && perfil) {
    redirect(perfil.role === 'admin' ? '/admin' : '/reservas');
  }

  const esAdministracion = sp.admin === '1';

  return (
    <div className="flex flex-col items-center gap-6 py-8">
      <div className="text-center">
        <h1>{esAdministracion ? 'Acceso administrativo' : 'Iniciar sesión'}</h1>
        <p className="mt-1 text-mute">
          {esAdministracion
            ? 'Ingresa con la cuenta administrativa de demostración.'
            : 'Usa tu correo y contraseña para reservar el cowork o sala.'}
        </p>
      </div>
      {sp.inactivo === '1' && (
        <p role="alert" className="w-full max-w-md rounded-lg bg-badbg px-3 py-2 text-sm text-bad">
          Tu cuenta está inhabilitada. Contáctate con el Hub Providencia.
        </p>
      )}
      {sp.restablecido === '1' && (
        <p role="status" className="w-full max-w-md rounded-lg bg-okbg px-3 py-2 text-sm text-ok">
          Enlace enviado. Revisa tu correo y define una nueva contraseña.
        </p>
      )}
      <LoginForm administracion={esAdministracion} />
    </div>
  );
}
