import Link from 'next/link';
import { getPerfil } from '@/lib/auth';
import { createSupabaseServer } from '@/lib/supabase/server';
import { bloquesDelDia, fechaLocal, hh, convertirLocalAUtc } from '@/lib/tiempo';

export const metadata = { title: 'Hub Providencia · Sistema de gestión de reservas' };

interface EspacioPublico {
  id: number;
  nombre: string;
  tipo: string;
  piso: string | null;
  capacidad: number;
  descripcion: string | null;
  reglas: string | null;
  imagen_url: string | null;
  max_horas_reserva: number | null;
  requiere_aprobacion: boolean;
}

interface Disponible {
  space_id: number;
  inicio: string;
  fin: string;
  estado: string;
}

function etiquetaEstado(estado: string): string {
  if (estado === 'pendiente_aprobacion') return 'Pendiente';
  if (estado === 'confirmada' || estado === 'checkin' || estado === 'en_uso') return 'Ocupado';
  return 'Libre';
}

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
      {/* Hero */}
      <section className="panel grid items-center gap-6 overflow-hidden border-brand/30 bg-gradient-to-br from-brandbg via-surface to-white p-5 shadow-sm sm:gap-8 sm:p-8 md:grid-cols-[1.15fr_1fr]">
        <div className="space-y-4">
          <span className="tag t-confirmada">Centro de Innovación Pública</span>
          <h1 className="max-w-2xl text-3xl leading-tight sm:text-4xl">
            Reserva el cowork y las salas del Hub Providencia
          </h1>
          <p className="max-w-xl text-base text-mute sm:text-lg">
            Mira en vivo cómo está cada espacio, reserva tu bloque y haz check-in al llegar.
            Lunes a jueves 08:30–18:00 y viernes 08:30–17:00.
          </p>
          <div className="flex flex-col gap-2 pt-1 sm:flex-row sm:flex-wrap">
            {perfil ? (
              <Link href="/reservas" className="btn w-full sm:w-auto">Reservar ahora</Link>
            ) : (
              <>
                <Link href="/registro" className="btn w-full sm:w-auto">Crear cuenta</Link>
                <Link href="/login" className="btn btn-sec w-full sm:w-auto">Iniciar sesión</Link>
              </>
            )}
            <a href="#disponibilidad" className="btn btn-sec w-full sm:w-auto">Ver disponibilidad</a>
          </div>
        </div>
        <div className="relative overflow-hidden rounded-card border border-edge bg-white p-2 shadow-md sm:p-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/assets/edificio.png"
            alt="Plano del edificio del Hub Providencia: piso -1 industrias creativas, piso 1 cowork, salas y espacio de charlas, piso 2 prototipado y GovTech Lab"
            className="max-h-[320px] w-full rounded-xl object-contain sm:max-h-[390px]"
            loading="lazy"
          />
        </div>
      </section>

      {/* Disponibilidad en vivo */}
      <section id="disponibilidad" className="scroll-mt-36 space-y-4 sm:scroll-mt-28">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2>Cómo está hasta la hora</h2>
            <p className="mt-1 text-mute">
              {cerradoFinDeSemana
                ? 'Hoy es fin de semana: el espacio permanece cerrado.'
                : `Disponibilidad de hoy en ${hh(desde)}.`}
            </p>
          </div>
          {!perfil && (
            <Link href="/registro" className="btn btn-sec">Crear cuenta para reservar</Link>
          )}
        </div>

        {cerradoFinDeSemana ? (
          <div className="card text-mute">
            El cowork abre de lunes a viernes. Vuelve a consultar un día hábil.
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-4 text-xs text-mute">
              <span><i className="leyenda-dot mr-1 border border-brand bg-surface" />Libre</span>
              <span><i className="leyenda-dot mr-1 bg-badbg outline outline-1 outline-bad" />Ocupado</span>
              <span><i className="leyenda-dot mr-1 bg-alertbg outline outline-1 outline-alertline" />Pendiente de aprobación</span>
              <span><i className="leyenda-dot mr-1 bg-line" />Pasado</span>
            </div>

            {espacios.map((e) => {
              const reservas = disponibilidad.filter((r) => r.space_id === e.id);
              return (
                <article key={e.id} className="card space-y-3">
                  <header className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="text-lg">{e.nombre}</h3>
                      <p className="text-sm text-mute">
                        {e.piso ?? '·'} · {e.capacidad} personas
                        {e.max_horas_reserva ? ` · máx. ${e.max_horas_reserva} h por reserva` : ''}
                        {e.requiere_aprobacion ? ' · requiere aprobación' : ''}
                      </p>
                    </div>
                    {perfil && (
                      <Link href={`/reservas?espacio=${e.id}`} className="btn px-3 py-1.5 text-sm">
                        Reservar
                      </Link>
                    )}
                  </header>

                  {e.descripcion && <p className="text-sm">{e.descripcion}</p>}
                  {e.reglas && <p className="text-xs text-mute">Reglas: {e.reglas}</p>}

                  <div className="overflow-x-auto pb-1">
                    <div className="flex min-w-max gap-1">
                      {bloques.map((b) => {
                        const iniIso = b.inicio.toISOString();
                        const finIso = b.fin.toISOString();
                        const r = reservas.find(
                          (x) =>
                            new Date(x.inicio).getTime() < new Date(finIso).getTime() &&
                            new Date(x.fin).getTime() > new Date(iniIso).getTime(),
                        );
                        const esAhora =
                          b.inicio.getTime() <= ahora && ahora < b.fin.getTime();
                        let fondo = 'border border-brand bg-surface';
                        if (b.esPasado) fondo = 'border border-line bg-section opacity-60';
                        else if (r?.estado === 'pendiente_aprobacion')
                          fondo = 'border border-alertline bg-alertbg';
                        else if (r) fondo = 'border border-transparent bg-badbg';
                        return (
                          <div
                            key={iniIso}
                            title={`${hh(b.inicio)} · ${etiquetaEstado(r?.estado ?? '')}`}
                            className={`flex w-9 shrink-0 flex-col items-center rounded-md py-1.5 text-[10px] ${fondo} ${
                              esAhora ? 'ring-2 ring-focus' : ''
                            }`}
                          >
                            <span className="font-bold">{hh(b.inicio)}</span>
                            <span>{etiquetaEstado(r?.estado ?? '')}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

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
