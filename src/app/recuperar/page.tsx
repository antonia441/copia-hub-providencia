import { redirect } from 'next/navigation';
import { getPerfil } from '@/lib/auth';
import { RecuperarForm } from './RecuperarForm';

export const metadata = { title: 'Recuperar contraseña · Hub Providencia' };

export default async function RecuperarPage() {
  const { user, perfil } = await getPerfil();
  if (user && perfil) redirect(perfil.role === 'admin' ? '/admin' : '/reservas');

  return (
    <div className="mx-auto flex max-w-md flex-col gap-6 py-8">
      <div className="text-center">
        <h1>Recuperar contraseña</h1>
        <p className="mt-1 text-mute">
          Te enviaremos un enlace para definir una nueva contraseña.
        </p>
      </div>
      <RecuperarForm />
    </div>
  );
}
