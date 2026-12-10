import { requireAdmin } from '@/lib/auth';
import { createSupabaseServer } from '@/lib/supabase/server';
import { fechaHoraTexto, hh } from '@/lib/tiempo';
import { EventoForm } from './EventoForm';
import { ToggleEvento } from './ToggleEvento';
import { AsistenciaBoton } from './AsistenciaBoton';
import { EditarEventoForm } from './EditarEventoForm';
import { SolicitudEventoRevision } from './SolicitudEventoRevision';

export const metadata = { title: 'Eventos · Administración' };

interface EventoAdmin {
  id: number;
  titulo: string;
  inicio: string;
  fin: string;
  descripcion: string | null;
  space_id: number | null;
  cupo: number;
  activo: boolean;
  estado: 'pendiente' | 'aprobado' | 'rechazado';
  solicitado_por: string | null;
  asistentes: string | null;
  spaces: { nombre: string } | null;
  inscripciones: { id: number; asistio_at: string | null; profiles: { nombre_completo: string; correo: string; rut: string } | null }[];
}

export default async function EventosAdminPage() {
  await requireAdmin();
  const supabase = await createSupabaseServer();

  const { data: eventosRaw, error: errorEventos } = await supabase
    .from('eventos')
    .select('id, titulo, descripcion, inicio, fin, cupo, activo, estado, solicitado_por, asistentes, space_id, spaces(nombre), inscripciones(id, asistio_at, profiles(nombre_completo, correo, rut))')
    .order('inicio', { ascending: false });
  const eventos = (eventosRaw ?? []) as unknown as EventoAdmin[];

  const { data: espaciosRaw } = await supabase.from('spaces').select('id, nombre').order('id');
  const solicitudes = eventos.filter((evento) => evento.estado === 'pendiente');
  const publicados = eventos.filter((evento) => evento.estado !== 'pendiente');

  return (
    <div className="space-y-5">
      <section className="panel">
        <h1>Eventos</h1>
        <p className="mt-1 text-mute">Crea y administra eventos. Los eventos publicados aparecen en la pestaña Eventos para que las personas se inscriban.</p>
      </section>

      {errorEventos && <p role="alert" className="card text-sm text-bad">No se pudieron cargar los eventos: {errorEventos.message}. Revisa que la migración 0003_eventos.sql esté aplicada y que esta cuenta tenga rol de administrador.</p>}

      <EventoForm espacios={(espaciosRaw ?? []) as { id: number; nombre: string }[]} />

      {solicitudes.length > 0 && (
        <section className="space-y-3">
          <div>
            <p className="eyebrow">Pendientes de revisión</p>
            <h2 className="mt-1">Solicitudes de eventos</h2>
          </div>
          {solicitudes.map((solicitud) => (
            <article key={solicitud.id} className="card space-y-3">
              <div>
                <h3>{solicitud.titulo}</h3>
                <p className="mt-1 text-sm text-mute">
                  {fechaHoraTexto(solicitud.inicio)} a {hh(solicitud.fin)}
                  {' · '}{solicitud.spaces?.nombre ?? 'Sin espacio'}
                  {' · '}{solicitud.asistentes ?? `${solicitud.cupo} invitados`}
                </p>
                {solicitud.descripcion && (
                  <p className="mt-2 text-sm">{solicitud.descripcion}</p>
                )}
              </div>
              <SolicitudEventoRevision id={solicitud.id} />
            </article>
          ))}
        </section>
      )}

      <div className="space-y-4">
        {publicados.length === 0 && <div className="card text-mute">Aún no hay eventos publicados.</div>}
        {publicados.map((e) => (
          <article key={e.id} className="card space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-lg">{e.titulo}</h2>
                <p className="text-sm text-mute">
                  {fechaHoraTexto(e.inicio)} a {hh(e.fin)} · {e.spaces?.nombre ?? 'Sin espacio'} ·{' '}
                  {e.inscripciones.length}/{e.cupo} invitados
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className={`tag ${e.activo ? 't-checkin' : 't-cancelada'}`}>{e.activo ? 'Publicado' : 'Oculto'}</span>
                <ToggleEvento id={e.id} activo={e.activo} />
              </div>
            </div>
            <EditarEventoForm evento={e} espacios={(espaciosRaw ?? []) as { id: number; nombre: string }[]} />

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
                          <th className="bg-section px-3 py-2 text-left">Asistencia</th>
                      </tr>
                    </thead>
                    <tbody>
                      {e.inscripciones.map((i) => (
                        <tr key={i.id} className="border-t border-line">
                          <td className="px-3 py-2">{i.profiles?.nombre_completo}</td>
                          <td className="px-3 py-2">{i.profiles?.rut}</td>
                          <td className="px-3 py-2">{i.profiles?.correo}</td>
                          <td className="px-3 py-2"><AsistenciaBoton id={i.id} asistio={!!i.asistio_at} /></td>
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
