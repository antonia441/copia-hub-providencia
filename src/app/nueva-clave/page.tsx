import { redirect } from 'next/navigation';
import { getPerfil } from '@/lib/auth';
import { NuevaClaveForm } from './NuevaClaveForm';

export const metadata = { title: 'Nueva contraseña · Hub Providencia' };

export default async function NuevaClavePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const { user, perfil } = await getPerfil();
  if (!user) redirect('/login');
  if (!perfil) redirect('/registro');
  if (!perfil.activo) redirect('/login?inactivo=1');

  const desdeRecuperacion = sp.desde === 'recuperacion';
  const modoLibre = perfil.debe_cambiar_password === true || desdeRecuperacion;

  return (
    <div className="mx-auto flex max-w-md flex-col gap-6 py-8">
      <div className="text-center">
        <h1>{modoLibre ? 'Define tu nueva contraseña' : 'Cambiar contraseña'}</h1>
        <p className="mt-1 text-mute">
          {perfil.debe_cambiar_password
            ? 'Esta cuenta fue creada con una contraseña temporal. Debes definir una nueva para continuar.'
            : 'Por seguridad, usa una contraseña de al menos 8 caracteres.'}
        </p>
      </div>
      <NuevaClaveForm modoLibre={modoLibre} />
    </div>
  );
}
