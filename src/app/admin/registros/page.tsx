import Link from 'next/link';
import { requireAdmin } from '@/lib/auth';
import { createSupabaseServer } from '@/lib/supabase/server';
import {
  ACTIVIDADES_PROVIDENCIA,
  COMO_SUPO_HUB,
  COMUNAS_RM,
  ETIQUETAS_ESTADO,
  ESTADOS_RESERVA,
  GENEROS,
  OCUPACIONES,
  type EstadoReserva,
} from '@/lib/constantes';
import { leerFiltros, queryStringFiltros } from '@/lib/filtros-admin';
import { consultarReservas, comunasEnReservas } from '@/lib/consultas-admin';
import { fechaHoraTexto, hh } from '@/lib/tiempo';
import type { ReservaConEspacio } from '@/lib/reservas';
import type { Espacio } from '@/lib/reservas';

export const metadata = { title: 'Registros · Administración' };

export default async function RegistrosPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdmin();
  const sp = await searchParams;
  const plano: Record<string, string> = {};
  for (const [k, v] of Object.entries(sp)) if (typeof v === 'string') plano[k] = v;

  const filtros = leerFiltros(new URLSearchParams(plano));
  const supabase = await createSupabaseServer();
  const filas = (await consultarReservas(supabase, filtros)) as unknown as ReservaConEspacio[];
  const { data: espaciosRaw } = await supabase.from('spaces').select('*').order('id');
  const espacios = (espaciosRaw ?? []) as Espacio[];
  const comunasExistentes = await comunasEnReservas(supabase);
  const comunas = [...new Set([...COMUNAS_RM, ...comunasExistentes])].sort();
  const qs = queryStringFiltros(filtros);

  return (
    <div className="space-y-5">
      <section className="panel flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1>Registros de uso</h1>
          <p className="mt-1 text-mute">{filas.length} reservas encontradas.</p>
        </div>
        <Link href="/admin/registros?estado=pendiente_aprobacion" className="btn btn-sec">
          Ver solicitudes pendientes
        </Link>
        <Link href={`/admin/registros/exportar${qs ? `?${qs}` : ''}`} className="btn">
          Exportar CSV / Excel
        </Link>
      </section>

      <form method="get" className="card grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="sm:col-span-2 lg:col-span-4">
          <label htmlFor="q" className="etiqueta">Buscar por RUT o nombre</label>
          <input id="q" name="q" defaultValue={filtros.q} className="input" placeholder="Ej.: 12.345.678-5 o Ana" />
        </div>
        <div>
          <label htmlFor="desde" className="etiqueta">Desde</label>
          <input id="desde" name="desde" type="date" defaultValue={filtros.desde ?? ''} className="input" />
        </div>
        <div>
          <label htmlFor="hasta" className="etiqueta">Hasta</label>
          <input id="hasta" name="hasta" type="date" defaultValue={filtros.hasta ?? ''} className="input" />
        </div>
        <div>
          <label htmlFor="space_id" className="etiqueta">Espacio</label>
          <select id="space_id" name="space_id" defaultValue={filtros.spaceId ?? ''} className="input">
            <option value="">Todos</option>
            {espacios.map((e) => (
              <option key={e.id} value={e.id}>{e.nombre}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="comuna" className="etiqueta">Comuna</label>
          <select id="comuna" name="comuna" defaultValue={filtros.comuna} className="input">
            <option value="">Todas</option>
            {comunas.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="actividad" className="etiqueta">Actividad en Providencia</label>
          <select id="actividad" name="actividad" defaultValue={filtros.actividad} className="input">
            <option value="">Todas</option>
            {ACTIVIDADES_PROVIDENCIA.map((a) => (
              <option key={a.valor} value={a.valor}>{a.etiqueta}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="ocupacion" className="etiqueta">Ocupación</label>
          <select id="ocupacion" name="ocupacion" defaultValue={filtros.ocupacion} className="input">
            <option value="">Todas</option>
            {OCUPACIONES.map((o) => (
              <option key={o.valor} value={o.valor}>{o.etiqueta}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="genero" className="etiqueta">Género</label>
          <select id="genero" name="genero" defaultValue={filtros.genero} className="input">
            <option value="">Todos</option>
            {GENEROS.map((g) => (
              <option key={g.valor} value={g.valor}>{g.etiqueta}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="estado" className="etiqueta">Estado</label>
          <select id="estado" name="estado" defaultValue={filtros.estado} className="input">
            <option value="">Todos</option>
            {ESTADOS_RESERVA.map((e) => (
              <option key={e} value={e}>{ETIQUETAS_ESTADO[e]}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="rango_edad" className="etiqueta">Edad</label>
          <select id="rango_edad" name="rango_edad" defaultValue={filtros.rangoEdad} className="input">
            <option value="">Todas</option>
            <option value="menor30">Menos de 30</option>
            <option value="30-44">30 a 44</option>
            <option value="45-59">45 a 59</option>
            <option value="mayor60">60 o más</option>
          </select>
        </div>
        <div>
          <label htmlFor="como_supo" className="etiqueta">Cómo supo del Hub</label>
          <select id="como_supo" name="como_supo" defaultValue={filtros.comoSupo} className="input">
            <option value="">Todos</option>
            {COMO_SUPO_HUB.map((c) => (
              <option key={c.valor} value={c.valor}>{c.etiqueta}</option>
            ))}
          </select>
        </div>
        <div className="flex gap-2 sm:col-span-2 lg:col-span-4">
          <button type="submit" className="btn">Filtrar</button>
          <Link href="/admin/registros" className="btn btn-sec">Limpiar filtros</Link>
        </div>
      </form>

      <div className="card overflow-x-auto p-0">
        <table className="w-full min-w-[900px] border-collapse text-sm">
          <thead>
            <tr>
              <th className="bg-section px-3 py-2 text-left">Inicio</th>
              <th className="bg-section px-3 py-2 text-left">Espacio</th>
              <th className="bg-section px-3 py-2 text-left">Nombre · RUT</th>
              <th className="bg-section px-3 py-2 text-left">Comuna</th>
              <th className="bg-section px-3 py-2 text-left">Actividad</th>
              <th className="bg-section px-3 py-2 text-left">Ocupación</th>
              <th className="bg-section px-3 py-2 text-left">Género</th>
              <th className="bg-section px-3 py-2 text-left">Edad</th>
              <th className="bg-section px-3 py-2 text-left">Cómo supo del Hub</th>
              <th className="bg-section px-3 py-2 text-left">Estado</th>
              <th className="bg-section px-3 py-2 text-left">Check-in</th>
            </tr>
          </thead>
          <tbody>
            {filas.length === 0 && (
              <tr>
                <td colSpan={11} className="px-3 py-6 text-center text-mute">
                  No hay reservas con esos filtros.
                </td>
              </tr>
            )}
            {filas.map((r) => (
              <tr key={r.id} className="border-t border-line hover:bg-brandbg/40">
                <td className="px-3 py-2">
                  <Link href={`/admin/registros/${r.id}`} className="font-semibold text-brand-deep underline">
                    {fechaHoraTexto(r.inicio)}
                  </Link>
                  <span className="block text-xs text-mute">a {hh(r.fin)}</span>
                </td>
                <td className="px-3 py-2">{r.spaces?.nombre}</td>
                <td className="px-3 py-2">
                  {r.nombre_completo}
                  <span className="block text-xs text-mute">{r.rut}</span>
                </td>
                <td className="px-3 py-2">{r.comuna}</td>
                <td className="px-3 py-2">{r.actividad_providencia}</td>
                <td className="px-3 py-2">{r.ocupacion}</td>
                <td className="px-3 py-2">{r.genero}</td>
                <td className="px-3 py-2">{r.edad ?? '—'}</td>
                <td className="px-3 py-2">
                  {r.como_supo_hub === 'otro' ? r.como_supo_otro : r.como_supo_hub}
                </td>
                <td className="px-3 py-2">
                  <span className={`tag t-${r.estado}`}>{ETIQUETAS_ESTADO[r.estado as EstadoReserva]}</span>
                </td>
                <td className="px-3 py-2">{r.checkin_at ? hh(r.checkin_at) : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
