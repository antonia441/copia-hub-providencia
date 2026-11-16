import Link from 'next/link';
import { requireAdmin } from '@/lib/auth';
import { createSupabaseServer } from '@/lib/supabase/server';
import type { Espacio } from '@/lib/reservas';
import { EspacioForm } from './EspacioForm';
import { ToggleEspacio } from './ToggleEspacio';

export const metadata = { title: 'Espacios · Administración' };

export default async function EspaciosPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdmin();
  const sp = await searchParams;
  const editar = Number(sp.editar ?? 0);
  const nuevo = sp.nuevo === '1';

  const supabase = await createSupabaseServer();
  const { data } = await supabase.from('spaces').select('*').order('piso').order('id');
  const espacios = (data ?? []) as Espacio[];
  const espacioEditando = editar > 0 ? espacios.find((e) => e.id === editar) : undefined;

  return (
    <div className="space-y-5">
      <section className="panel flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1>Gestión de espacios</h1>
          <p className="mt-1 text-mute">Crea, edita, activa o desactiva los espacios reservables.</p>
        </div>
        {!nuevo && !editar && (
          <Link href="/admin/espacios?nuevo=1" className="btn">
            Crear espacio
          </Link>
        )}
      </section>

      {(nuevo || espacioEditando) && (
        <EspacioForm espacio={espacioEditando} />
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {espacios.map((e) => (
          <article key={e.id} className="card space-y-3">
            <div className="flex aspect-[16/9] items-center justify-center overflow-hidden rounded-lg bg-section">
              {e.imagen_url ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img src={e.imagen_url} alt={e.nombre} className="h-full w-full object-cover" loading="lazy" />
              ) : (
                <span className="px-4 text-center text-xs text-mute">
                  Sin imagen · agrega <b>/assets/espacios/{e.nombre.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.jpg</b>
                </span>
              )}
            </div>
            <div>
              <h2 className="text-lg">{e.nombre}</h2>
              <p className="text-sm text-mute">
                {e.piso ?? '·'} · {e.capacidad} personas · máx. {e.max_bloques}{' '}
                {e.max_bloques === 1 ? 'hora' : 'horas'}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className={`tag ${e.activo ? 't-checkin' : 't-cancelada'}`}>
                {e.activo ? 'Activo' : 'Inactivo'}
              </span>
              <div className="flex gap-2">
                <Link href={`/admin/espacios?editar=${e.id}`} className="btn btn-sec px-3 py-1 text-xs">
                  Editar
                </Link>
                <ToggleEspacio id={e.id} activo={e.activo} />
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
