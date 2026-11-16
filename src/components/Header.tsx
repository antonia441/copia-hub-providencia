import Link from 'next/link';
import { getPerfil } from '@/lib/auth';
import { logout } from '@/app/auth/actions';
import { ThemeToggle } from './ThemeToggle';

export async function Header() {
  const { perfil } = await getPerfil();
  const esAdmin = perfil?.role === 'admin';

  return (
    <header className="sticky top-0 z-20 border-b-4 border-brand bg-surface/95 backdrop-blur">
      <div className="contenedor flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
        <Link href="/" className="flex min-w-0 items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/assets/logo-hub.png"
            alt="Logo del Hub Providencia"
            className="h-12 w-12 shrink-0 rounded-full"
          />
          <span className="truncate text-lg font-bold text-ink sm:text-xl">
            Hub Providencia
          </span>
        </Link>

        <nav
          aria-label="Navegación principal"
          className="order-3 flex w-full flex-wrap gap-1 sm:order-none sm:w-auto sm:flex-1"
        >
          {perfil && (
            <>
              <Link href="/reservas" className="nav-link">
                Reservar
              </Link>
              <Link href="/mis-reservas" className="nav-link">
                Mis reservas
              </Link>
              <Link href="/eventos" className="nav-link">
                Eventos
              </Link>
              <Link href="/perfil" className="nav-link">
                Mi perfil
              </Link>
              {esAdmin && (
                <Link href="/admin" className="nav-link">
                  Administración
                </Link>
              )}
            </>
          )}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <ThemeToggle />
          {perfil ? (
            <>
              <span className="hidden max-w-[180px] truncate text-sm text-mute md:inline">
                {perfil.nombre_completo}
              </span>
              <form action={logout}>
                <button type="submit" className="btn btn-sec px-3 py-1.5 text-sm">
                  Salir
                </button>
              </form>
            </>
          ) : (
            <>
              <Link href="/login" className="nav-link">
                Entrar
              </Link>
              <Link href="/registro" className="btn px-3 py-1.5 text-sm">
                Crear cuenta
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
