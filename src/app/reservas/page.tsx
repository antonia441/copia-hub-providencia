import { requireUser } from '@/lib/auth';
import { checkinTimeoutSegundos } from '@/lib/settings';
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
  const { data: usoRaw } = await supabase.from('reservations').select('inicio,fin')
    .eq('user_id', perfil.id).in('estado', ['pendiente_aprobacion', 'confirmada', 'checkin', 'en_uso']);
  const semanaKey = (fecha: string) => {
    const [y, m, d] = fecha.split('-').map(Number);
    const lunes = new Date(Date.UTC(y, m - 1, d));
    const dia = lunes.getUTCDay() || 7;
    lunes.setUTCDate(lunes.getUTCDate() - dia + 1);
    return lunes.toISOString().slice(0, 10);
  };
  const usadoSemana = (usoRaw ?? []).filter((r) => semanaKey(fechaLocal(new Date(r.inicio))) === semanaKey(hoy))
    .reduce((sum, r) => sum + (new Date(r.fin).getTime() - new Date(r.inicio).getTime()) / 3600000, 0);
  const usadoMes = (usoRaw ?? []).filter((r) => fechaLocal(new Date(r.inicio)).slice(0, 7) === hoy.slice(0, 7))
    .reduce((sum, r) => sum + (new Date(r.fin).getTime() - new Date(r.inicio).getTime()) / 3600000, 0);
  const saldoSemanal = perfil.limite_horas_semanal == null ? null : Math.max(0, perfil.limite_horas_semanal - usadoSemana);
  const saldoMensual = perfil.limite_horas_mensual == null ? null : Math.max(0, perfil.limite_horas_mensual - usadoMes);

  return (
    <div className="space-y-6 py-4">
      <div className="panel">
        <h1>Reservar un espacio</h1>
        <p className="mt-1 text-mute">
          Elige el espacio, la fecha y el bloque. El calendario es compartido: nadie más
          puede tomar un bloque ya reservado. El check-in vence{' '}
          <b className="text-ink">{await checkinTimeoutSegundos()} segundos</b> después del inicio.
        </p>
        {perfil.residente && perfil.residente_space_id && <p className="mt-2 text-sm text-brand-deep">Tienes habilitación de residente para el período {perfil.residente_desde} a {perfil.residente_hasta}. La asignación es temporal y puedes reservar otros espacios disponibles.</p>}
        {(perfil.limite_horas_semanal != null || perfil.limite_horas_mensual != null) && <p className="mt-1 text-sm text-mute">Límites de uso: {perfil.limite_horas_semanal != null ? `${perfil.limite_horas_semanal} h/semana` : ''}{perfil.limite_horas_semanal != null && perfil.limite_horas_mensual != null ? ' · ' : ''}{perfil.limite_horas_mensual != null ? `${perfil.limite_horas_mensual} h/mes` : ''}. Se contabilizan las reservas activas de tu cuenta.</p>}
      </div>

      {espacios.length === 0 ? (
        <div className="card">No hay espacios disponibles por ahora.</div>
      ) : (
        <ReservarForm
          espacios={JSON.parse(JSON.stringify(espacios))}
          legales={JSON.parse(JSON.stringify(legales))}
          ocupacion={JSON.parse(JSON.stringify(ocupacion))}
          fechas={Array.from({ length: 7 }, (_, i) => sumarDias(hoy, i))}
          espacioInicial={espacioInicial}
          perfil={JSON.parse(JSON.stringify(perfil))}
          versionLegal={versionLegalActual(legales)}
          saldoSemanal={saldoSemanal}
          saldoMensual={saldoMensual}
        />
      )}
    </div>
  );
}
