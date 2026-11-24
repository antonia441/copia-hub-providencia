'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const secciones = [
  { href: '/admin', etiqueta: 'Panel' },
  { href: '/admin/registros', etiqueta: 'Registros' },
  { href: '/admin/eventos', etiqueta: 'Eventos' },
  { href: '/admin/espacios', etiqueta: 'Espacios' },
  { href: '/admin/usuarios', etiqueta: 'Usuarios' },
  { href: '/admin/residencia', etiqueta: 'Residencia y horas' },
];

export function AdminNav() {
  const ruta = usePathname();
  return (
    <nav aria-label="Secciones de administración" className="flex flex-wrap gap-2">
      {secciones.map((s) => {
        const activa = s.href === '/admin' ? ruta === '/admin' : ruta.startsWith(s.href);
        return (
          <Link
            key={s.href}
            href={s.href}
            aria-current={activa ? 'page' : undefined}
            className={`nav-link ${activa ? 'nav-link-activo' : ''}`}
          >
            {s.etiqueta}
          </Link>
        );
      })}
    </nav>
  );
}
