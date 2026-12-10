import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireAdmin } from '@/lib/auth';
import { createSupabaseServer } from '@/lib/supabase/server';
import { ETIQUETAS_ESTADO, type EstadoReserva } from '@/lib/constantes';
import { fechaHoraTexto, hh } from '@/lib/tiempo';
import type { ReservaConEspacio } from '@/lib/reservas';
import { AccionesReserva } from './acciones-reserva';
import { RevisionReservaForm } from './RevisionReservaForm';

export const metadata = { title: 'Detalle de reserva · Administración' };

interface EventoReserva {
  id: number;
  ts: string;
  evento: string;
  actor: string;
  detalle: string | null;
}

export default async function DetalleReservaPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  const supabase = await createSupabaseServer();

  const { data: r } = await supabase
    .from('reservations')
    .select('*, spaces(nombre, piso, tipo), profiles(rut, nombre_completo, correo, comuna)')
    .eq('id', Number(id))
    .maybeSingle();
  if (!r) notFound();

  const reserva = r as unknown as ReservaConEspacio & {
    profiles: { rut: string; nombre_completo: string; correo: string; comuna: string } | null;
  };

  const { data: eventos } = await supabase
    .from('reservation_events')
    .select('*')
    .eq('reservation_id', reserva.id)
    .order('ts', { ascending: false });
  const historial = (eventos ?? []) as EventoReserva[];

  const descarga = reserva.archivo_ruta
    ? await supabase.storage.from('archivos-reservas').createSignedUrl(reserva.archivo_ruta, 600, {
        download: reserva.archivo_nombre || 'archivo-reserva',
      })
    : null;

  const siNo = (v: boolean) => (v ? 'Sí' : 'No');

  return (
    <div className="space-y-5">
      <Link href="/admin/registros" className="nav-link">
        ← Volver a registros
      </Link>

      <section className="panel flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1>Reserva #{reserva.id}</h1>
          <p className="mt-1 text-mute">
            {reserva.spaces?.nombre} · {reserva.spaces?.piso} ·{' '}
            {fechaHoraTexto(reserva.inicio)} a {hh(reserva.fin)}
          </p>
        </div>
        <span className={`tag t-${reserva.estado}`}>
          {ETIQUETAS_ESTADO[reserva.estado as EstadoReserva]}
        </span>
      </section>

      {(reserva.archivo_ruta || reserva.estado === 'pendiente_aprobacion') && (
        <section className="card space-y-3">
          <h2>Revisión de la reserva</h2>
          {descarga?.data && <a href={descarga.data.signedUrl} className="btn btn-sec max-w-full break-all">Descargar {reserva.archivo_nombre}</a>}
          {descarga?.error && <p role="alert" className="text-bad">El archivo adjunto no está disponible.</p>}
          {reserva.minutos_aprobados != null && <p>Tiempo estimado aprobado: {reserva.minutos_aprobados} min.</p>}
          {reserva.estado === 'pendiente_aprobacion' && <RevisionReservaForm id={reserva.id} tieneArchivo={!!reserva.archivo_ruta} />}
        </section>
      )}

      <AccionesReserva id={reserva.id} estado={reserva.estado} />

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="card">
          <h2 className="mb-3">Datos del titular</h2>
          <dl className="grid grid-cols-1 gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
            <div><dt className="text-mute">Nombre</dt><dd className="font-semibold">{reserva.nombre_completo}</dd></div>
            <div><dt className="text-mute">RUT</dt><dd className="font-semibold">{reserva.rut}</dd></div>
            <div><dt className="text-mute">Correo</dt><dd className="font-semibold">{reserva.correo ?? '—'}</dd></div>
            <div><dt className="text-mute">Celular</dt><dd className="font-semibold">{reserva.celular ?? '—'}</dd></div>
            <div><dt className="text-mute">Comuna</dt><dd className="font-semibold">{reserva.comuna ?? '—'}</dd></div>
            <div><dt className="text-mute">Actividad en Providencia</dt><dd className="font-semibold">{reserva.actividad_providencia ?? '—'}</dd></div>
            <div><dt className="text-mute">Ocupación</dt><dd className="font-semibold">{reserva.ocupacion ?? '—'}</dd></div>
            <div><dt className="text-mute">Género</dt><dd className="font-semibold">{reserva.genero ?? '—'}</dd></div>
            <div><dt className="text-mute">Edad</dt><dd className="font-semibold">{reserva.edad ?? '—'}</dd></div>
            <div><dt className="text-mute">Cómo supo del Hub</dt><dd className="font-semibold">
              {reserva.como_supo_hub === 'otro'
                ? (reserva.como_supo_otro ?? 'Otro')
                : (reserva.como_supo_hub ?? '—')}
            </dd></div>
          </dl>
        </div>

        <div className="card">
          <h2 className="mb-3">Evidencia de declaraciones legales</h2>
          <ul className="space-y-2 text-sm">
            <li>Datos personales: <b>{siNo(reserva.acepta_datos)}</b></li>
            <li>Uso de imagen: <b>{siNo(reserva.acepta_imagen)}</b></li>
            <li>Responsabilidad: <b>{siNo(reserva.acepta_responsabilidad)}</b></li>
          </ul>
          <dl className="mt-4 space-y-2 text-sm">
            <div><dt className="text-mute">Fecha y hora de aceptación</dt><dd className="font-semibold">{reserva.aceptado_at ? fechaHoraTexto(reserva.aceptado_at) : '—'}</dd></div>
            <div><dt className="text-mute">Versión del texto legal</dt><dd className="font-semibold">{reserva.legal_version || '—'}</dd></div>
            <div><dt className="text-mute">Check-in</dt><dd className="font-semibold">{reserva.checkin_at ? fechaHoraTexto(reserva.checkin_at) : '—'}</dd></div>
            <div><dt className="text-mute">Check-out</dt><dd className="font-semibold">{reserva.checkout_at ? fechaHoraTexto(reserva.checkout_at) : '—'}</dd></div>
            <div><dt className="text-mute">Cancelada</dt><dd className="font-semibold">{reserva.cancelada_at ? fechaHoraTexto(reserva.cancelada_at) : '—'}</dd></div>
          </dl>
        </div>
      </section>

      <section className="card">
        <h2 className="mb-2">Snapshot de datos al reservar</h2>
        <pre className="overflow-x-auto rounded-lg bg-section p-3 text-xs text-ink">
          {JSON.stringify(reserva.snapshot, null, 2)}
        </pre>
      </section>

      <section className="card">
        <h2 className="mb-3">Bitácora</h2>
        {historial.length > 0 ? (
          <ul className="space-y-2 text-sm">
            {historial.map((e) => (
              <li key={e.id} className="flex flex-wrap gap-2 border-b border-line pb-2 last:border-0">
                <span className="font-semibold">{fechaHoraTexto(e.ts)}</span>
                <span className="tag t-confirmada">{e.evento}</span>
                <span className="text-mute">{e.actor}</span>
                {e.detalle && <span className="w-full text-mute">{e.detalle}</span>}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-mute">Sin eventos registrados.</p>
        )}
      </section>
    </div>
  );
}
