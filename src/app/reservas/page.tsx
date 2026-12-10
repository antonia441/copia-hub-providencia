import { requireUser } from '@/lib/auth';
import { checkinTimeoutSegundos, limiteHorasSemanalesGlobal } from '@/lib/settings';
import { createSupabaseServer } from '@/lib/supabase/server';
import {
  convertirLocalAUtc,
  fechaLocal,
  sumarDias,
} from '@/lib/tiempo';
import {
  versionLegalActual,
  type Espacio,
  type Ocupacion,
  type TextoLegal,
} from '@/lib/reservas';
import { ReservarForm } from './ReservarForm';

export const metadata = { title: 'Reservar · Hub Providencia' };

export default async function ReservasPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const espacioInicial = Number(sp.espacio ?? 0) || null;
  const { perfil } = await requireUser();
  const supabase = await createSupabaseServer();

  // Autolimpieza: expira reservas sin check-in antes de calcular la parrilla.
  await supabase.rpc('marcar_expiradas', {
    timeout_segundos: await checkinTimeoutSegundos(),
  });

  const { data: espaciosRaw } = await supabase
    .from('spaces')
    .select('*')
    .eq('activo', true)
    .order('piso')
    .order('id');
  const espacios = (espaciosRaw ?? []) as Espacio[];

  const { data: legalesRaw } = await supabase
    .from('legal_texts')
    .select('clave, version, texto')
    .eq('vigente', true);
  const legales = (legalesRaw ?? []) as TextoLegal[];

  const hoy = fechaLocal(Date.now());
  const desde = convertirLocalAUtc(new Date(Number(hoy.slice(0, 4)), Number(hoy.slice(5, 7)) - 1, Number(hoy.slice(8, 10)), 0, 0, 0, 0));
  const ultimaFecha = sumarDias(hoy, 7);
  const hasta = convertirLocalAUtc(
    new Date(
      Number(ultimaFecha.slice(0, 4)),
      Number(ultimaFecha.slice(5, 7)) - 1,
      Number(ultimaFecha.slice(8, 10)),
      0, 0, 0, 0,
    ),
  );

  const { data: ocupacionRaw } = await supabase.rpc('ocupacion_espacios', {
    desde: desde.toISOString(),
    hasta: hasta.toISOString(),
  });
  const ocupacion = (ocupacionRaw ?? []) as Ocupacion[];
  const laboratorioId = espacios.find((espacio) =>
    /laboratorio de impresión|prototipado/i.test(espacio.nombre),
  )?.id;
  const [anio, mes] = hoy.split('-').map(Number);
  const inicioConsulta = convertirLocalAUtc(new Date(anio, mes - 1, 1));
  const { data: usoRaw } = await supabase.from('reservations').select('space_id,inicio,fin,estado,archivo_ruta,minutos_aprobados')
    .eq('user_id', perfil.id).gte('inicio', inicioConsulta.toISOString()).lt('inicio', hasta.toISOString())
    .in('estado', ['pendiente', 'pendiente_aprobacion', 'confirmada', 'checkin', 'en_uso', 'finalizada', 'checkout_automatico']);
  const semanaKey = (fecha: string) => {
    const [y, m, d] = fecha.split('-').map(Number);
    const lunes = new Date(Date.UTC(y, m - 1, d));
    const dia = lunes.getUTCDay() || 7;
    lunes.setUTCDate(lunes.getUTCDate() - dia + 1);
    return lunes.toISOString().slice(0, 10);
  };
  const usoSemanal = new Map<string, number>();
  let usadoMensual = 0;
  for (const r of usoRaw ?? []) {
    if (r.archivo_ruta && r.estado === 'pendiente_aprobacion') continue;
    const semana = semanaKey(fechaLocal(new Date(r.inicio)));
    const horas = r.minutos_aprobados != null
      ? r.minutos_aprobados / 60
      : (new Date(r.fin).getTime() - new Date(r.inicio).getTime()) / 3600000;
    usoSemanal.set(semana, (usoSemanal.get(semana) ?? 0) + horas);
    if (r.space_id === laboratorioId) usadoMensual += horas;
  }
  const limiteSemanal = perfil.limite_horas_semanal ?? await limiteHorasSemanalesGlobal();
  const limiteMensual = perfil.limite_horas_mensual ?? limiteSemanal * 4;
  const fechas = Array.from({ length: 7 }, (_, i) => sumarDias(hoy, i));
  const saldosPorFecha = Object.fromEntries(fechas.map((fecha) => [
    fecha, Math.max(0, limiteSemanal - (usoSemanal.get(semanaKey(fecha)) ?? 0)),
  ]));
  const residenteVigente = perfil.residente && !!perfil.residente_space_id
    && !!perfil.residente_desde && !!perfil.residente_hasta
    && hoy >= perfil.residente_desde && hoy <= perfil.residente_hasta;

  return (
    <div className="space-y-6 py-4 sm:py-6">
      <header className="max-w-3xl">
        <p className="eyebrow">Nueva reserva</p>
        <h1 className="mt-2">Reservar un espacio</h1>
        <p className="section-copy">
          Elige el espacio, la fecha y el bloque. El calendario es compartido y el
          check-in vence <b className="text-ink">{await checkinTimeoutSegundos()} segundos</b>{' '}
          después del inicio.
        </p>
        {residenteVigente && (
          <p className="mt-4 rounded-control bg-okbg px-4 py-3 text-sm text-ok">
            Residencia habilitada por concurso · período {perfil.residente_desde} a{' '}
            {perfil.residente_hasta}.
          </p>
        )}
      </header>

      {espacios.length === 0 ? (
        <div className="card">No hay espacios disponibles por ahora.</div>
      ) : (
        <ReservarForm
          espacios={JSON.parse(JSON.stringify(espacios))}
          legales={JSON.parse(JSON.stringify(legales))}
          ocupacion={JSON.parse(JSON.stringify(ocupacion))}
          fechas={fechas}
          espacioInicial={espacioInicial}
          perfil={JSON.parse(JSON.stringify(perfil))}
          versionLegal={versionLegalActual(legales)}
          saldosPorFecha={saldosPorFecha}
          limiteSemanal={limiteSemanal}
          limiteMensual={limiteMensual}
          usadoMensual={usadoMensual}
        />
      )}
    </div>
  );
}
