import { requireUser } from '@/lib/auth';
import { checkinTimeoutSegundos } from '@/lib/settings';
import { createSupabaseServer } from '@/lib/supabase/server';
import type { ReservaConEspacio } from '@/lib/reservas';
import { MisReservasCliente } from './MisReservasCliente';

export const metadata = { title: 'Mis reservas · Hub Providencia' };

export default async function MisReservasPage() {
  await requireUser();
  const supabase = await createSupabaseServer();

  await supabase.rpc('marcar_expiradas', {
    timeout_segundos: await checkinTimeoutSegundos(),
  });

  const { data } = await supabase
    .from('reservations')
    .select('*, spaces(nombre, piso, tipo)')
    .order('inicio', { ascending: false })
    .limit(50);

  const reservas = (data ?? []) as unknown as ReservaConEspacio[];

  return (
    <div className="space-y-6 py-4">
      <div className="panel">
        <h1>Mis reservas</h1>
        <p className="mt-1 text-mute">
          Haz check-in al llegar. Si el plazo se vence, el sistema libera el bloque solo.
        </p>
      </div>
      <MisReservasCliente
        reservas={JSON.parse(JSON.stringify(reservas))}
        timeoutSegundos={await checkinTimeoutSegundos()}
      />
    </div>
  );
}
