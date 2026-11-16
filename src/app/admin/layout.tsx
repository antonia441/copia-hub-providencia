import Link from 'next/link';
import { requireAdmin } from '@/lib/auth';

export default async function AdminLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  await requireAdmin();

  return (
    <div className="space-y-6 py-4">
      <nav aria-label="Secciones de administración" className="flex flex-wrap gap-2">
        <Link href="/admin" className="nav-link nav-link-activo">
          Panel
        </Link>
        <Link href="/admin/registros" className="nav-link">
          Registros
        </Link>
        <Link href="/admin/espacios" className="nav-link">
          Espacios
        </Link>
        <Link href="/admin/usuarios" className="nav-link">
          Usuarios
        </Link>
      </nav>
      {children}
    </div>
  );
}
