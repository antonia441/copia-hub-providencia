import { requireAdmin, type Perfil } from '@/lib/auth';
import { createSupabaseServer } from '@/lib/supabase/server';
import { limiteHorasSemanalesGlobal } from '@/lib/settings';
import { LimiteGlobalForm } from './LimiteGlobalForm';
import { PermisosUsuario } from '../usuarios/PermisosUsuario';

export const metadata = { title: 'Residencia y horas · Administración' };

export default async function ResidenciaAdminPage() {
  await requireAdmin();
  const supabase = await createSupabaseServer();
  const [{ data: perfilesRaw }, { data: espaciosRaw, error: errorEspacios }] = await Promise.all([
    supabase.from('profiles').select('*').order('nombre_completo').limit(1000),
    supabase.from('spaces').select('id,nombre').eq('solo_residentes', true).eq('activo', true).order('id'),
  ]);
  const perfiles = (perfilesRaw ?? []) as unknown as Perfil[];
  const espacios = (espaciosRaw ?? []) as { id: number; nombre: string }[];
  const residentes = perfiles.filter((p) => p.residente);

  return <div className="space-y-5">
    <section className="panel">
      <h1>Residencia y horas semanales</h1>
      <p className="mt-1 text-mute">El espacio de residencia solo es visible y reservable por la cuenta que administración habilite para el período indicado. La autorización se asigna por concurso desde esta página.</p>
    </section>
    <LimiteGlobalForm horas={await limiteHorasSemanalesGlobal()} />
    {errorEspacios && <p role="alert" className="card text-sm text-bad">No se encontró la configuración de residencia. Aplica la migración 0008_residencia_y_cupo_semanal.sql.</p>}
    <section className="card space-y-3">
      <h2>Asignaciones vigentes y cuentas</h2>
      <p className="text-sm text-mute">Las horas por persona se pueden dejar vacías para heredar el límite global.</p>
      {perfiles.length === 0 && <p className="text-sm text-mute">No hay cuentas registradas.</p>}
      <div className="divide-y divide-line">
        {perfiles.map((p) => <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
          <div><p className="font-semibold">{p.nombre_completo}</p><p className="text-xs text-mute">RUT {p.rut} · {p.correo}{p.residente ? ` · Residente ${p.residente_desde ?? ''} a ${p.residente_hasta ?? ''}` : ''}</p></div>
          <PermisosUsuario id={p.id} datos={p} espacios={espacios} />
        </div>)}
      </div>
      {residentes.length > 0 && <p className="text-xs text-mute">Cuentas habilitadas como residente: {residentes.length}.</p>}
    </section>
  </div>;
}
