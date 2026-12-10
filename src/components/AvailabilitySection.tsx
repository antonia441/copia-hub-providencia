import Link from 'next/link';
import { hh, type BloqueHorario } from '@/lib/tiempo';
import { SectionHeading } from './ui/SectionHeading';

export interface EspacioPublico {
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

export interface Disponible {
  space_id: number;
  inicio: string;
  fin: string;
  estado: string;
}

interface AvailabilitySectionProps {
  autenticado: boolean;
  cerradoFinDeSemana: boolean;
  consultaDesde: Date;
  espacios: EspacioPublico[];
  disponibilidad: Disponible[];
  bloques: BloqueHorario[];
  ahora: number;
}

function etiquetaEstado(estado: string): string {
  if (estado === 'pendiente_aprobacion') return 'Pendiente';
  if (estado === 'confirmada' || estado === 'checkin' || estado === 'en_uso') return 'Ocupado';
  return 'Libre';
}

function claseBloque(
  bloque: BloqueHorario,
  reserva: Disponible | undefined,
  esAhora: boolean,
): string {
  let clase = 'border-brand/60 bg-surface text-ink hover:bg-brandbg';
  if (bloque.esPasado) clase = 'border-line bg-section text-mute opacity-60';
  else if (reserva?.estado === 'pendiente_aprobacion')
    clase = 'border-alertline bg-alertbg text-alert';
  else if (reserva) clase = 'border-bad/30 bg-badbg text-bad';
  if (esAhora) clase += ' ring-2 ring-focus ring-offset-2 ring-offset-base';
  return clase;
}

function AvailabilityLegend() {
  const estados = [
    { etiqueta: 'Libre', clase: 'border-brand bg-surface' },
    { etiqueta: 'Ocupado', clase: 'border-bad/30 bg-badbg' },
    { etiqueta: 'Pendiente', clase: 'border-alertline bg-alertbg' },
    { etiqueta: 'Pasado', clase: 'border-line bg-section' },
  ];

  return (
    <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-mute" aria-label="Leyenda de estados">
      {estados.map((estado) => (
        <span key={estado.etiqueta} className="inline-flex items-center gap-2">
          <i className={`leyenda-dot border ${estado.clase}`} aria-hidden="true" />
          {estado.etiqueta}
        </span>
      ))}
    </div>
  );
}

function SpaceAvailabilityCard({
  espacio,
  reservas,
  bloques,
  ahora,
  autenticado,
}: {
  espacio: EspacioPublico;
  reservas: Disponible[];
  bloques: BloqueHorario[];
  ahora: number;
  autenticado: boolean;
}) {
  return (
    <article className="card card-interactiva space-y-4">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="eyebrow">{espacio.piso ?? 'Ubicación por confirmar'}</p>
          <h3 className="mt-1">{espacio.nombre}</h3>
          <p className="mt-1 text-sm text-mute">
            {espacio.capacidad} personas
            {espacio.max_horas_reserva
              ? ` · máximo ${espacio.max_horas_reserva} h por reserva`
              : ''}
            {espacio.requiere_aprobacion ? ' · requiere aprobación' : ''}
          </p>
        </div>
        {autenticado && (
          <Link
            href={`/reservas?espacio=${espacio.id}`}
            className="btn px-3 py-1.5 text-sm"
          >
            Reservar
          </Link>
        )}
      </header>

      {espacio.descripcion && <p className="text-sm">{espacio.descripcion}</p>}
      {espacio.reglas && <p className="text-xs text-mute">Reglas: {espacio.reglas}</p>}

      <div>
        <p className="mb-2 text-xs font-semibold text-mute">
          Desliza para revisar todos los horarios
        </p>
        <div className="overflow-x-auto pb-2">
          <div className="flex min-w-max gap-2">
            {bloques.map((bloque) => {
              const inicio = bloque.inicio.toISOString();
              const fin = bloque.fin.toISOString();
              const reserva = reservas.find(
                (item) =>
                  new Date(item.inicio).getTime() < new Date(fin).getTime() &&
                  new Date(item.fin).getTime() > new Date(inicio).getTime(),
              );
              const esAhora =
                bloque.inicio.getTime() <= ahora && ahora < bloque.fin.getTime();

              return (
                <div
                  key={inicio}
                  title={`${hh(bloque.inicio)} · ${etiquetaEstado(reserva?.estado ?? '')}`}
                  className={`flex min-h-14 w-16 shrink-0 flex-col items-center justify-center rounded-control border px-1 py-2 text-center text-[11px] ${claseBloque(
                    bloque,
                    reserva,
                    esAhora,
                  )}`}
                >
                  <span className="font-bold">{hh(bloque.inicio)}</span>
                  <span>{etiquetaEstado(reserva?.estado ?? '')}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </article>
  );
}

export function AvailabilitySection({
  autenticado,
  cerradoFinDeSemana,
  consultaDesde,
  espacios,
  disponibilidad,
  bloques,
  ahora,
}: AvailabilitySectionProps) {
  return (
    <section id="disponibilidad" className="scroll-mt-36 space-y-6 sm:scroll-mt-28">
      <SectionHeading
        eyebrow="Disponibilidad en vivo"
        title="Encuentra tu próximo bloque"
        description={
          cerradoFinDeSemana
            ? 'Hoy es fin de semana: el espacio permanece cerrado.'
            : `Estado actualizado a las ${hh(consultaDesde)}.`
        }
        action={
          !autenticado ? (
            <Link href="/registro" className="btn btn-sec">
              Crear cuenta para reservar
            </Link>
          ) : undefined
        }
      />

      {cerradoFinDeSemana ? (
        <div className="card text-mute">
          El cowork abre de lunes a viernes. Vuelve a consultar un día hábil.
        </div>
      ) : (
        <div className="space-y-4">
          <AvailabilityLegend />
          {espacios.map((espacio) => (
            <SpaceAvailabilityCard
              key={espacio.id}
              espacio={espacio}
              reservas={disponibilidad.filter((item) => item.space_id === espacio.id)}
              bloques={bloques}
              ahora={ahora}
              autenticado={autenticado}
            />
          ))}
        </div>
      )}
    </section>
  );
}
