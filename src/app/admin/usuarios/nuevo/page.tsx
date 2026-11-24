import Link from 'next/link';
import { requireAdmin } from '@/lib/auth';
import { UsuarioAsistidoForm } from '../UsuarioAsistidoForm';

export const metadata = { title: 'Registro asistido · Administración' };
export default async function NuevoUsuarioAdminPage() {
  await requireAdmin();
  return <div className="mx-auto max-w-3xl space-y-4">
    <Link href="/admin/usuarios" className="nav-link">← Volver a usuarios</Link>
    <UsuarioAsistidoForm />
  </div>;
}
