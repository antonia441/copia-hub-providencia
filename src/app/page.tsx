import Link from 'next/link';
import { getPerfil } from '@/lib/auth';
import { createSupabaseServer } from '@/lib/supabase/server';
import { bloquesDelDia, fechaLocal, convertirLocalAUtc } from '@/lib/tiempo';
import { HomeHero } from '@/components/HomeHero';
import {
  AvailabilitySection,
  type Disponible,
  type EspacioPublico,
} from '@/components/AvailabilitySection';

export const metadata = { title: 'Hub Providencia · Sistema de gestión de reservas' };

export default async function InicioPage() {
  const { perfil } = await getPerfil();
  const supabase = await createSupabaseServer();

  const { data: espaciosRaw } = await supabase.rpc('espacios_publicos');
  const espacios = (espaciosRaw ?? []) as unknown as EspacioPublico[];

  const hoy = fechaLocal(Date.now());
  const [y, m, d] = hoy.split('-').map(Number);
  const desde = convertirLocalAUtc(new Date(y, m - 1, d, 0, 0, 0, 0));
  const hasta = convertirLocalAUtc(new Date(y, m - 1, d + 1, 0, 0, 0, 0));
  const { data: dispRaw } = await supabase.rpc('disponibilidad', {
    desde: desde.toISOString(),
    hasta: hasta.toISOString(),
  });
  const disponibilidad = (dispRaw ?? []) as unknown as Disponible[];
  const bloques = bloquesDelDia(hoy);
  const ahora = new Date().getTime();
  const cerradoFinDeSemana = bloques.length === 0;

  const pasos = [
    ['1. Crea tu cuenta', 'Completa el formulario del Hub una sola vez; tus datos se precargan en cada reserva.'],
    ['2. Reserva el bloque', 'Elige espacio, fecha y horario. Acepta las tres declaraciones legales.'],
    ['3. Haz check-in al llegar', 'Confirma tu llegada a tiempo; si no, el bloque se libera para otra persona.'],
  ];

  return (
    <div className="space-y-8 py-4 sm:space-y-10 sm:py-7">
      <HomeHero autenticado={!!perfil} />

      <AvailabilitySection
        autenticado={!!perfil}
        cerradoFinDeSemana={cerradoFinDeSemana}
        consultaDesde={desde}
        espacios={espacios}
        disponibilidad={disponibilidad}
        bloques={bloques}
        ahora={ahora}
      />

      {/* Cómo funciona */}
      <section className="space-y-4">
        <h2>Cómo funciona</h2>
        <ol className="grid gap-4 sm:grid-cols-3">
          {pasos.map(([titulo, texto]) => (
            <li key={titulo} className="card aparecer">
              <h3 className="text-brand-deep">{titulo}</h3>
              <p className="mt-1 text-sm text-mute">{texto}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Horarios */}
      <section id="horarios" className="grid gap-4 sm:grid-cols-3">
        <div className="card"><h3>Lunes a jueves</h3><p className="mt-1 text-2xl font-bold text-brand-deep">08:30–18:00</p></div>
        <div className="card"><h3>Viernes</h3><p className="mt-1 text-2xl font-bold text-brand-deep">08:30–17:00</p></div>
        <div className="card"><h3>Sábado y domingo</h3><p className="mt-1 text-2xl font-bold text-bad">Cerrado</p></div>
      </section>

      <section className="panel flex flex-wrap items-center justify-between gap-3">
        <p className="font-semibold">Reserva tu bloque en pocos pasos.</p>
        <Link href={perfil ? '/reservas' : '/registro'} className="btn">Reservar</Link>
      </section>
    </div>
  );
}
