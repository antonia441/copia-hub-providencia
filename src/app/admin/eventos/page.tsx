import { requireAdmin } from '@/lib/auth';
import { createSupabaseServer } from '@/lib/supabase/server';
import { fechaHoraTexto, hh } from '@/lib/tiempo';
import { EventoForm } from './EventoForm';
import { ToggleEvento } from './ToggleEvento';

export const metadata = { title: 'Eventos · Administración' };

interface EventoAdmin {
  id: number;
  titulo: string;
  inicio: string;
  fin: string;
  cupo: number;
  activo: boolean;
  spaces: { nombre: string } | null;
  inscripciones: { id: number; profiles: { nombre_completo: string; correo: string; rut: string } | null }[];
}

export default async function EventosAdminPage() {
  await requireAdmin();
  const supabase = await createSupabaseServer();

  const { data: eventosRaw } = await supabase
    .from('eventos')
    .select('id, titulo, inicio, fin, cupo, activo, spaces(nombre), inscripciones(id, profiles(nombre_completo, correo, rut))')
    .order('inicio', { ascending: false });
  const eventos = (eventosRaw ?? []) as unknown as EventoAdmin[];

  const { data: espaciosRaw } = await supabase.from('spaces').select('id, nombre').order('id');

  return (
    <div className="space-y-5">
      <section className="panel">
        <h1>Eventos</h1>
        <p className="mt-1 text-mute">Programa actividades abiertas con cupo. Las personas se inscriben desde la sección Eventos.</p>
      </section>

      <EventoForm espacios={(espaciosRaw ?? []) as { id: number; nombre: string }[]} />

      <div className="space-y-4">
        {eventos.length === 0 && <div className="card text-mute">Aún no hay eventos.</div>}
        {eventos.map((e) => (
          <article key={e.id} className="card space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-lg">{e.titulo}</h2>
                <p className="text-sm text-mute">
                  {fechaHoraTexto(e.inicio)} a {hh(e.fin)} · {e.spaces?.nombre ?? 'Sin espacio'} ·{' '}
                  {e.inscripciones.length}/{e.cupo} inscritos
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className={`tag ${e.activo ? 't-checkin' : 't-cancelada'}`}>{e.activo ? 'Publicado' : 'Oculto'}</span>
                <ToggleEvento id={e.id} activo={e.activo} />
              </div>
            </div>

            {e.inscripciones.length > 0 && (
              <details>
                <summary className="cursor-pointer font-semibold text-brand-deep">Ver inscritos</summary>
                <div className="overflow-x-auto">
                  <table className="mt-2 w-full min-w-[480px] text-sm">
                    <thead>
                      <tr>
                        <th className="bg-section px-3 py-2 text-left">Nombre</th>
                        <th className="bg-section px-3 py-2 text-left">RUT</th>
                        <th className="bg-section px-3 py-2 text-left">Correo</th>
                      </tr>
                    </thead>
                    <tbody>
                      {e.inscripciones.map((i) => (
                        <tr key={i.id} className="border-t border-line">
                          <td className="px-3 py-2">{i.profiles?.nombre_completo}</td>
                          <td className="px-3 py-2">{i.profiles?.rut}</td>
                          <td className="px-3 py-2">{i.profiles?.correo}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </details>
            )}
          </article>
        ))}
      </div>
    </div>
  );
}
