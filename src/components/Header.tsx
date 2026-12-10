import Link from 'next/link';
import { getPerfil } from '@/lib/auth';
import { logout } from '@/app/auth/actions';
import { ThemeToggle } from './ThemeToggle';
import { MainNav } from './MainNav';
import { AuthActions } from './AuthActions';
import { fechaLocal } from '@/lib/tiempo';

export async function Header() {
  const { perfil } = await getPerfil();
  const esAdmin = perfil?.role === 'admin';
  const hoy = fechaLocal(Date.now());
  const residenteVigente = !!perfil?.residente && !!perfil.residente_space_id
    && !!perfil.residente_desde && !!perfil.residente_hasta
    && hoy >= perfil.residente_desde && hoy <= perfil.residente_hasta;

  return (
    <header className="sticky top-0 z-20 border-b border-edge bg-surface/95 shadow-subtle backdrop-blur-xl">
      <div className="contenedor flex flex-wrap items-center gap-x-4 gap-y-2 py-2.5 sm:gap-x-5 sm:py-3">
        <Link href="/" className="flex min-w-0 items-center gap-2.5 rounded-control">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/assets/logo-hub.png"
            alt="Logo del Hub Providencia"
            className="h-10 w-10 shrink-0 rounded-full sm:h-11 sm:w-11"
          />
          <span className="truncate text-lg font-bold tracking-tight text-ink sm:text-xl">
            Hub Providencia
          </span>
        </Link>

        {perfil && (
          <MainNav
            esAdmin={esAdmin}
            nombreUsuario={perfil.nombre_completo}
            residenteUrl={
              residenteVigente
                ? `/reservas?espacio=${perfil.residente_space_id}`
                : undefined
            }
            cerrarSesion={logout}
          />
        )}

        {!perfil ? (
          <nav aria-label="Acceso a tu cuenta" className="order-3 w-full sm:order-none sm:ml-auto sm:w-auto">
            <AuthActions className="grid grid-cols-2 sm:flex" showAdmin />
          </nav>
        ) : (
          <div className="ml-auto hidden items-center gap-2 md:flex">
            <ThemeToggle />
            {residenteVigente && (
              <Link href={`/reservas?espacio=${perfil.residente_space_id}`} className="tag t-checkin">
                Residente · acceso vigente
              </Link>
            )}
            <span className="hidden max-w-[160px] truncate text-sm text-mute lg:inline">{perfil.nombre_completo}</span>
            <form action={logout}>
              <button type="submit" className="btn btn-sec px-3 py-1.5 text-sm">Salir</button>
            </form>
          </div>
        )}
        {!perfil && (
          <div className="ml-auto hidden sm:block">
            <ThemeToggle />
          </div>
        )}
        {perfil && (
          <div className="ml-auto md:hidden">
            <ThemeToggle />
          </div>
        )}
      </div>
    </header>
  );
}
