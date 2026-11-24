import Link from 'next/link';
import { requireAdmin } from '@/lib/auth';
import { createSupabaseServer } from '@/lib/supabase/server';
import { fechaTexto } from '@/lib/tiempo';
import type { Perfil } from '@/lib/auth';
import { RolBotones } from './RolBotones';
import { PermisosUsuario } from './PermisosUsuario';

export const metadata = { title: 'Usuarios · Administración' };

export default async function UsuariosPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { perfil: actual } = await requireAdmin();
  const sp = await searchParams;
  const q = typeof sp.q === 'string' ? sp.q.trim().slice(0, 80) : '';

  const supabase = await createSupabaseServer();
  let query = supabase
    .from('profiles')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(500);
  if (q) {
    const limpio = q.replace(/[,%]/g, ' ').trim();
    query = query.or(`rut.ilike.%${limpio}%,nombre_completo.ilike.%${limpio}%,correo.ilike.%${limpio}%`);
  }
  const { data } = await query;
  const usuarios = (data ?? []) as unknown as Perfil[];
  const { data: espaciosRaw } = await supabase.from('spaces').select('id,nombre').order('nombre');
  const espacios = (espaciosRaw ?? []) as { id: number; nombre: string }[];

  return (
    <div className="space-y-5">
      <section className="panel space-y-3">
        <h1>Gestión de usuarios</h1>
        <p className="text-mute">
          Administra roles, habilitaciones temporales de residente y límites de horas semanales o mensuales.
        </p>
        <form method="get" className="flex flex-wrap gap-2">
          <input name="q" defaultValue={q} className="input max-w-sm" placeholder="Buscar por RUT, nombre o correo" />
          <button type="submit" className="btn">Buscar</button>
          {q && <Link href="/admin/usuarios" className="btn btn-sec">Limpiar</Link>}
        </form>
      </section>

      <div className="card overflow-x-auto p-0">
        <table className="w-full min-w-[820px] border-collapse text-sm">
          <thead>
            <tr>
              <th className="bg-section px-3 py-2 text-left">Nombre</th>
              <th className="bg-section px-3 py-2 text-left">RUT</th>
              <th className="bg-section px-3 py-2 text-left">Correo</th>
              <th className="bg-section px-3 py-2 text-left">Comuna</th>
              <th className="bg-section px-3 py-2 text-left">Celular</th>
              <th className="bg-section px-3 py-2 text-left">Registrado</th>
              <th className="bg-section px-3 py-2 text-left">Rol</th>
          <th className="bg-section px-3 py-2 text-left">Permisos y acción</th>
            </tr>
          </thead>
          <tbody>
            {usuarios.length === 0 && (
              <tr><td colSpan={8} className="px-3 py-6 text-center text-mute">Sin resultados.</td></tr>
            )}
            {usuarios.map((u) => (
              <tr key={u.id} className="border-t border-line hover:bg-brandbg/40">
                <td className="px-3 py-2 font-semibold">{u.nombre_completo}</td>
                <td className="px-3 py-2">{u.rut}</td>
                <td className="px-3 py-2">{u.correo}</td>
                <td className="px-3 py-2">{u.comuna}</td>
                <td className="px-3 py-2">{u.celular}</td>
                <td className="px-3 py-2">{fechaTexto(u.created_at)}</td>
                <td className="px-3 py-2">
                  <span className={`tag ${u.role === 'admin' ? 't-checkin' : 't-pendiente'}`}>
                    {u.role === 'admin' ? 'Administración' : 'Usuario'}
                  </span>
                </td>
                <td className="px-3 py-2">
                  <RolBotones id={u.id} rol={u.role} esActual={u.id === actual.id} />
                  <PermisosUsuario id={u.id} datos={u} espacios={espacios} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
