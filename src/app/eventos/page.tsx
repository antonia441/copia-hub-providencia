import { requireUser } from '@/lib/auth';
import { createSupabaseServer } from '@/lib/supabase/server';
import { fechaHoraTexto, hh } from '@/lib/tiempo';
import { InscripcionBoton } from './InscripcionBoton';
import { SolicitarEventoForm } from './SolicitarEventoForm';

export const metadata = { title: 'Eventos · Hub Providencia' };

interface EventoRow {
  id: number;
  titulo: string;
  descripcion: string | null;
  inicio: string;
  fin: string;
  cupo: number;
  spaces: { nombre: string; piso: string | null } | null;
}

export default async function EventosPage() {
  await requireUser();
  const supabase = await createSupabaseServer();

  const { data: eventosRaw } = await supabase
    .from('eventos')
    .select('id, titulo, descripcion, inicio, fin, cupo, spaces(nombre, piso)')
    .eq('activo', true)
    .eq('estado', 'aprobado')
    .gt('fin', new Date().toISOString())
    .order('inicio', { ascending: true });
  const eventos = (eventosRaw ?? []) as unknown as EventoRow[];
  const { data: espaciosRaw } = await supabase.from('spaces').select('id,nombre').eq('activo', true).order('nombre');

  const { data: resumenRaw } = await supabase.rpc('resumen_eventos');
  const resumen = new Map(
    ((resumenRaw ?? []) as { evento_id: number; inscritos: number; ya_inscrito: boolean }[]).map(
      (r) => [r.evento_id, r],
    ),
  );

  return (
    <div className="space-y-6 py-4">
      <div className="panel">
        <h1>Eventos</h1>
        <p className="mt-1 text-mute">Inscríbete en las actividades del Hub. Los cupos son limitados.</p>
      </div>

      <SolicitarEventoForm espacios={(espaciosRaw ?? []) as { id: number; nombre: string }[]} />

      {eventos.length === 0 ? (
        <div className="card text-center text-mute">No hay eventos programados por ahora.</div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {eventos.map((e) => {
            const r = resumen.get(e.id);
            const inscritos = r?.inscritos ?? 0;
            const yaInscrito = r?.ya_inscrito ?? false;
            const lleno = inscritos >= e.cupo;
            return (
              <article key={e.id} className="card aparecer space-y-3">
                <div>
                  <h2 className="text-lg">{e.titulo}</h2>
                  <p className="text-sm text-mute">
                    {fechaHoraTexto(e.inicio)} a {hh(e.fin)}
                    {e.spaces ? ` · ${e.spaces.nombre}` : ''}
                    {e.spaces?.piso ? ` · ${e.spaces.piso}` : ''}
                  </p>
                </div>
                {e.descripcion && <p className="text-sm">{e.descripcion}</p>}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="tag t-confirmada">
                    {inscritos}/{e.cupo} inscritos
                  </span>
                  <InscripcionBoton eventoId={e.id} yaInscrito={yaInscrito} lleno={lleno} />
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
