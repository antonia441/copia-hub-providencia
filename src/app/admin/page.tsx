import Link from 'next/link';
import { requireAdmin } from '@/lib/auth';
import { createSupabaseServer } from '@/lib/supabase/server';
import { convertirLocalAUtc, fechaLocal, hh, sumarDias } from '@/lib/tiempo';
import { ETIQUETAS_ESTADO, type EstadoReserva } from '@/lib/constantes';
import type { ReservaConEspacio, Espacio } from '@/lib/reservas';

export const metadata = { title: 'Panel · Administración' };

function isoDeLocal(fecha: string, hora: number): Date {
  const [y, m, d] = fecha.split('-').map(Number);
  return convertirLocalAUtc(new Date(y, m - 1, d, hora, 0, 0, 0));
}

export default async function AdminPage() {
  const { perfil } = await requireAdmin();
  const supabase = await createSupabaseServer();

  const { data: espaciosRaw } = await supabase.from('spaces').select('*').order('piso').order('id');
  const espacios = (espaciosRaw ?? []) as Espacio[];

  const hoy = fechaLocal(Date.now());
  const inicioHoy = isoDeLocal(hoy, 0);
  const finHoy = isoDeLocal(sumarDias(hoy, 1), 0);
  const hace60 = isoDeLocal(sumarDias(hoy, -60), 0);

  const { data: reservasRaw } = await supabase
    .from('reservations')
    .select('*, spaces(nombre, piso, tipo)')
    .gte('inicio', hace60.toISOString())
    .order('inicio', { ascending: true })
    .limit(3000);
  const reservas = (reservasRaw ?? []) as unknown as ReservaConEspacio[];

  const delDia = reservas.filter(
    (r) => new Date(r.inicio) >= inicioHoy && new Date(r.inicio) < finHoy,
  );
  const enUso = reservas.filter((r) => r.estado === 'checkin');
  const activas = reservas.filter((r) => ['pendiente', 'confirmada', 'checkin'].includes(r.estado));
  const checkinsHoy = reservas.filter(
    (r) => r.checkin_at && new Date(r.checkin_at) >= inicioHoy && new Date(r.checkin_at) < finHoy,
  ).length;
  const expiradas7d = reservas.filter(
    (r) =>
      r.estado === 'expirada' &&
      new Date(r.inicio) >= isoDeLocal(sumarDias(hoy, -7), 0),
  ).length;

  const horasHoy = Math.round(
    delDia
      .filter((r) => r.estado !== 'cancelada')
      .reduce((s, r) => s + (new Date(r.fin).getTime() - new Date(r.inicio).getTime()) / 3600000, 0) * 10,
  ) / 10;

  // Ocupación por espacio: bloques de hoy y reservas activas ahora
  const ocupacion = espacios.map((e) => {
    const bloquesHoy = delDia
      .filter((r) => r.space_id === e.id && r.estado !== 'cancelada')
      .reduce((s, r) => s + (new Date(r.fin).getTime() - new Date(r.inicio).getTime()) / 3600000, 0);
    const activasEspacio = activas.filter((r) => r.space_id === e.id).length;
    return { ...e, bloquesHoy, activasEspacio };
  });
  const maxBloques = Math.max(1, ...ocupacion.map((o) => o.bloquesHoy));

  // Usos por día (últimos 7 días): con check-in registrado
  const usosPorDia = Array.from({ length: 7 }, (_, i) => {
    const f = sumarDias(hoy, -(6 - i));
    const ini = isoDeLocal(f, 0);
    const fin = isoDeLocal(sumarDias(f, 1), 0);
    const cantidad = reservas.filter(
      (r) =>
        ['checkin', 'finalizada'].includes(r.estado) &&
        new Date(r.inicio) >= ini &&
        new Date(r.inicio) < fin,
    ).length;
    return { fecha: f, cantidad, etiqueta: new Date(isoDeLocal(f, 12)).toLocaleDateString('es-CL', { weekday: 'short' }) };
  });
  const maxUso = Math.max(1, ...usosPorDia.map((u) => u.cantidad));

  const kpis = [
    { titulo: 'Reservas de hoy', valor: String(delDia.length) },
    { titulo: 'En uso ahora', valor: String(enUso.length) },
    { titulo: 'Check-ins hoy', valor: String(checkinsHoy) },
    { titulo: 'Horas reservadas hoy', valor: `${horasHoy}` },
    { titulo: 'Reservas activas (60 días)', valor: String(activas.length) },
    { titulo: 'Expiradas (7 días)', valor: String(expiradas7d) },
  ];

  return (
    <div className="space-y-6">
      <section className="panel">
        <h1>Panel de indicadores</h1>
        <p className="mt-1 text-mute">Hola, {perfil.nombre_completo}. Resumen del uso del cowork.</p>
      </section>

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {kpis.map((k) => (
          <div key={k.titulo} className="card">
            <span className="text-sm text-mute">{k.titulo}</span>
            <strong className="mt-1 block text-3xl text-brand-deep">{k.valor}</strong>
          </div>
        ))}
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="card">
          <h2 className="mb-3">Ocupación por espacio (horas hoy)</h2>
          <ul className="space-y-2">
            {ocupacion.map((o) => (
              <li key={o.id} className="text-sm">
                <div className="flex justify-between gap-2">
                  <span className="truncate">{o.nombre}</span>
                  <span className="text-mute">{o.bloquesHoy.toFixed(1)} h · {o.activasEspacio} activas</span>
                </div>
                <span className="mt-1 block h-3 overflow-hidden rounded bg-line">
                  <span
                    className="block h-full rounded bg-brand transition-all"
                    style={{ width: `${(o.bloquesHoy / maxBloques) * 100}%` }}
                  />
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="card">
          <h2 className="mb-3">Usos con check-in por día</h2>
          <ul className="flex items-end gap-2">
            {usosPorDia.map((u) => (
              <li key={u.fecha} className="flex flex-1 flex-col items-center gap-1 text-xs">
                <span className="font-bold">{u.cantidad}</span>
                <span className="h-24 w-full overflow-hidden rounded bg-line">
                  <span
                    className="block w-full rounded bg-brand-deep transition-all"
                    style={{ height: `${(u.cantidad / maxUso) * 100}%`, marginTop: `${100 - (u.cantidad / maxUso) * 100}%` }}
                  />
                </span>
                <span className="text-mute">{u.etiqueta}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-mute">Reservas que pasaron a &quot;en uso&quot; en los últimos 7 días.</p>
        </div>
      </section>

      <section className="card">
        <h2 className="mb-3">Próximas reservas de hoy</h2>
        {delDia.length === 0 ? (
          <p className="text-sm text-mute">No hay reservas para hoy.</p>
        ) : (
          <ul className="divide-y divide-line">
            {delDia.slice(0, 12).map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                <span>
                  <b>{hh(r.inicio)}</b> · {r.spaces?.nombre ?? 'Espacio'} · {r.nombre_completo} ({r.rut})
                </span>
                <Link href={`/admin/registros/${r.id}`} className="tag t-confirmada">
                  {ETIQUETAS_ESTADO[r.estado as EstadoReserva]}
                </Link>
              </li>
            ))}
          </ul>
        )}
        <Link href="/admin/registros" className="btn btn-sec mt-4">
          Ver todos los registros
        </Link>
      </section>
    </div>
  );
}
