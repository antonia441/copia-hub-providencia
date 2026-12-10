import Link from 'next/link';

interface HomeHeroProps {
  autenticado: boolean;
}

export function HomeHero({ autenticado }: HomeHeroProps) {
  return (
    <section className="surface-raised grid items-center gap-8 overflow-hidden bg-gradient-to-br from-brandbg via-surface to-section p-6 sm:p-8 lg:grid-cols-[1.1fr_0.9fr] lg:p-10">
      <div className="max-w-2xl">
        <p className="eyebrow">Centro de Innovación Pública</p>
        <h1 className="mt-3 max-w-2xl">
          Reserva tu espacio en el Hub Providencia
        </h1>
        <p className="mt-4 max-w-xl text-lg leading-relaxed text-mute">
          Consulta la disponibilidad en vivo, reserva tu bloque y confirma tu llegada
          desde un solo lugar.
        </p>

        {autenticado && (
          <div className="mt-6">
            <Link href="/reservas" className="btn w-full sm:w-auto">
              Reservar ahora
            </Link>
          </div>
        )}

        {!autenticado && (
          <div className="mt-5">
            <Link href="/login?admin=1" className="btn btn-sec w-full sm:w-auto">
              Administración
            </Link>
          </div>
        )}

      </div>

      <div className="relative rounded-card border border-edge bg-surface p-3 shadow-card sm:p-4">
        <div className="absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-brand to-transparent" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/hub-providencia-google-maps.jpg"
          alt="Espacio interior del Hub Providencia"
          className="max-h-[360px] w-full rounded-control object-cover object-center"
          loading="lazy"
        />
      </div>
    </section>
  );
}
