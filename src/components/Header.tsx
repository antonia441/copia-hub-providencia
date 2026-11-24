import Link from 'next/link';
import { getPerfil } from '@/lib/auth';
import { logout } from '@/app/auth/actions';
import { ThemeToggle } from './ThemeToggle';
import { fechaLocal } from '@/lib/tiempo';

export async function Header() {
  const { perfil } = await getPerfil();
  const esAdmin = perfil?.role === 'admin';
  const hoy = fechaLocal(Date.now());
  const residenteVigente = !!perfil?.residente && !!perfil.residente_space_id
    && !!perfil.residente_desde && !!perfil.residente_hasta
    && hoy >= perfil.residente_desde && hoy <= perfil.residente_hasta;

  return (
    <header className="sticky top-0 z-20 border-b border-edge bg-surface/95 shadow-sm backdrop-blur">
      <div className="contenedor flex flex-wrap items-center gap-x-5 gap-y-2 py-2.5 sm:py-3">
        <Link href="/" className="flex min-w-0 items-center gap-2.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/assets/logo-hub.png"
            alt="Logo del Hub Providencia"
            className="h-10 w-10 shrink-0 rounded-full sm:h-11 sm:w-11"
          />
          <span className="truncate text-lg font-bold text-ink sm:text-xl">
            Hub Providencia
          </span>
        </Link>

        <nav
          aria-label="Navegación principal"
          className={`nav-mobile-scroll order-3 flex w-full gap-1 overflow-x-auto sm:order-none sm:w-auto sm:flex-1 ${perfil ? '' : 'hidden'}`}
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
              {esAdmin && <Link href="/admin" className="nav-link">Administración</Link>}
            </>
          )}
        </nav>

        {!perfil ? (
          <nav aria-label="Acceso a tu cuenta" className="order-3 grid w-full grid-cols-2 gap-2 sm:order-none sm:ml-auto sm:w-auto sm:min-w-64">
            <Link href="/login" className="btn btn-sec">Iniciar sesión</Link>
            <Link href="/registro" className="btn">Crear cuenta</Link>
          </nav>
        ) : (
          <div className="ml-auto flex items-center gap-2">
            <ThemeToggle />
            {residenteVigente && <Link href={`/reservas?espacio=${perfil.residente_space_id}`} className="tag t-checkin">Residente · acceso vigente</Link>}
            <span className="hidden max-w-[160px] truncate text-sm text-mute lg:inline">{perfil.nombre_completo}</span>
            <form action={logout}><button type="submit" className="btn btn-sec px-3 py-1.5 text-sm">Salir</button></form>
          </div>
        )}
        {!perfil && <div className="ml-auto hidden sm:block"><ThemeToggle /></div>}
      </div>
    </header>
  );
}
