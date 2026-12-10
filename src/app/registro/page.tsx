import { redirect } from 'next/navigation';
import { getPerfil } from '@/lib/auth';
import { RegistroForm } from './RegistroForm';

export const metadata = { title: 'Crear cuenta · Hub Providencia' };

export default async function RegistroPage() {
  const { user, perfil } = await getPerfil();
  if (user && perfil) redirect('/reservas');

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6 py-4 sm:py-8">
      <header className="max-w-2xl">
        <p className="eyebrow">Tu acceso al Hub</p>
        <h1 className="mt-2">Crear cuenta</h1>
        <p className="section-copy">
          Completa tus datos una sola vez. Se conservarán en tu perfil y se
          precargarán en cada reserva.
        </p>
      </header>
      <RegistroForm />
    </div>
  );
}
