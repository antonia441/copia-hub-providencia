'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

interface MainNavProps {
  esAdmin: boolean;
  nombreUsuario: string;
  residenteUrl?: string;
  cerrarSesion: () => Promise<void>;
}

const enlaces = [
  { href: '/reservas', etiqueta: 'Nueva reserva' },
  { href: '/mis-reservas', etiqueta: 'Mis reservas' },
  { href: '/eventos', etiqueta: 'Eventos' },
  { href: '/perfil', etiqueta: 'Mi perfil' },
];

export function MainNav({
  esAdmin,
  nombreUsuario,
  residenteUrl,
  cerrarSesion,
}: MainNavProps) {
  const ruta = usePathname();
  const [menuAbierto, setMenuAbierto] = useState(false);
  const items = esAdmin
    ? [...enlaces, { href: '/admin', etiqueta: 'Administración' }]
    : enlaces;

  useEffect(() => {
    setMenuAbierto(false);
  }, [ruta]);

  function esActivo(href: string) {
    return href === '/admin' ? ruta.startsWith('/admin') : ruta === href;
  }

  return (
    <>
      <nav aria-label="Navegación principal" className="hidden items-center gap-1 md:flex">
        {items.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            aria-current={esActivo(item.href) ? 'page' : undefined}
            className={`nav-link ${esActivo(item.href) ? 'nav-link-activo' : ''}`}
          >
            {item.etiqueta}
          </Link>
        ))}
      </nav>

      <button
        type="button"
        className="btn btn-sec ml-auto px-3 md:hidden"
        aria-expanded={menuAbierto}
        aria-controls="navegacion-movil"
        onClick={() => setMenuAbierto((abierto) => !abierto)}
      >
        {menuAbierto ? 'Cerrar' : 'Menú'}
      </button>

      {menuAbierto && (
        <nav
          id="navegacion-movil"
          aria-label="Navegación principal móvil"
          className="surface-raised order-last grid w-full gap-1 p-2 md:hidden"
        >
          {items.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={esActivo(item.href) ? 'page' : undefined}
              className={`nav-link ${esActivo(item.href) ? 'nav-link-activo' : ''}`}
            >
              {item.etiqueta}
            </Link>
          ))}
          {residenteUrl && (
            <Link href={residenteUrl} className="tag t-checkin mx-2 my-1 justify-center">
              Residente · acceso vigente
            </Link>
          )}
          <div className="mt-2 border-t border-line px-2 pt-3">
            <p className="mb-2 truncate text-sm text-mute">{nombreUsuario}</p>
            <form action={cerrarSesion}>
              <button type="submit" className="btn btn-sec w-full">
                Cerrar sesión
              </button>
            </form>
          </div>
        </nav>
      )}
    </>
  );
}
