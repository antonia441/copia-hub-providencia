import { redirect } from 'next/navigation';
import { getPerfil } from '@/lib/auth';
import { RegistroForm } from './RegistroForm';

export const metadata = { title: 'Crear cuenta · Hub Providencia' };

export default async function RegistroPage() {
  const { user, perfil } = await getPerfil();
  if (user && perfil) redirect('/reservas');

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6 py-8">
      <div className="text-center">
        <h1>Crear cuenta</h1>
        <p className="mt-1 text-mute">
          Estos datos son los del formulario del Hub. Quedarán guardados en tu perfil y
          se copiarán a cada reserva que hagas.
        </p>
      </div>
      <RegistroForm />
    </div>
  );
}
