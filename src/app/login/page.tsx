import { redirect } from 'next/navigation';
import { getPerfil } from '@/lib/auth';
import { LoginForm } from './LoginForm';

export default async function LoginPage() {
  const { user, perfil } = await getPerfil();
  if (user && perfil) {
    redirect(perfil.role === 'admin' ? '/admin' : '/reservas');
  }

  return (
    <div className="flex flex-col items-center gap-6 py-8">
      <div className="text-center">
        <h1>Iniciar sesión</h1>
        <p className="mt-1 text-mute">
          Usa tu correo y contraseña para reservar el cowork o sala.
        </p>
      </div>
      <LoginForm />
    </div>
  );
}
