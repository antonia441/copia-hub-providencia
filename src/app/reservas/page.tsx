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

  return (
    <div className="space-y-6 py-4">
      <div className="panel">
        <h1>Reservar un espacio</h1>
        <p className="mt-1 text-mute">
          Elige el espacio, la fecha y el bloque. El calendario es compartido: nadie más
          puede tomar un bloque ya reservado. El check-in vence{' '}
          <b className="text-ink">{await checkinTimeoutSegundos()} segundos</b> después del inicio.
        </p>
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
        />
      )}
    </div>
  );
}
