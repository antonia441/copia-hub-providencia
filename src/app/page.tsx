import Link from 'next/link';
import { getPerfil } from '@/lib/auth';

export default async function InicioPage() {
  const { perfil } = await getPerfil();

  return (
    <div className="space-y-8 py-6">
      <section className="panel grid items-center gap-6 md:grid-cols-2">
        <div className="space-y-4">
          <h1 className="text-3xl leading-tight">
            Reserva el cowork y las salas del Hub Providencia
          </h1>
          <p className="text-mute">
            El Centro de Innovación Pública de la Municipalidad de Providencia abre sus
            espacios de lunes a viernes. Crea tu cuenta, elige el espacio y el bloque,
            y haz check-in al llegar.
          </p>
          <div className="flex flex-wrap gap-3">
            {perfil ? (
              <Link href="/reservas" className="btn">
                Reservar ahora
              </Link>
            ) : (
              <>
                <Link href="/registro" className="btn">
                  Crear cuenta
                </Link>
                <Link href="/login" className="btn btn-sec">
                  Iniciar sesión
                </Link>
              </>
            )}
            <Link href="#horarios" className="btn btn-sec">
              Ver horarios
            </Link>
          </div>
        </div>
        <div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/assets/edificio.png"
            alt="Plano del edificio del Hub Providencia: piso -1 industrias creativas, piso 1 cowork, salas y espacio de charlas, piso 2 prototipado y GovTech Lab"
            className="w-full rounded-card border border-edge bg-surface"
            loading="lazy"
          />
        </div>
      </section>

      <section id="horarios" className="grid gap-4 sm:grid-cols-3">
        <div className="card">
          <h3>Lunes a jueves</h3>
          <p className="mt-1 text-2xl font-bold text-brand-deep">08:30–18:00</p>
        </div>
        <div className="card">
          <h3>Viernes</h3>
          <p className="mt-1 text-2xl font-bold text-brand-deep">08:30–17:00</p>
        </div>
        <div className="card">
          <h3>Sábado y domingo</h3>
          <p className="mt-1 text-2xl font-bold text-bad">Cerrado</p>
        </div>
      </section>

      <section className="space-y-4">
        <h2>Cómo funciona</h2>
        <ol className="grid gap-4 sm:grid-cols-3">
          {[
            ['1. Crea tu cuenta', 'Completa el formulario del Hub una sola vez; tus datos se precargan en cada reserva.'],
            ['2. Reserva el bloque', 'Elige espacio, fecha y horario. Acepta las tres declaraciones legales.'],
            ['3. Haz check-in al llegar', 'Confirma tu llegada a tiempo; si no, el bloque se libera para otra persona.'],
          ].map(([titulo, texto]) => (
            <li key={titulo} className="card aparecer">
              <h3 className="text-brand-deep">{titulo}</h3>
              <p className="mt-1 text-sm text-mute">{texto}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="space-y-4">
        <h2>Espacios</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[
            ['Cowork', 'espacios/cowork.jpg'],
            ['Salas de reuniones 1 y 2', 'espacios/salas-reuniones.jpg'],
            ['Espacio para charlas', 'espacios/charlas.jpg'],
            ['Espacio de prototipado', 'espacios/prototipado.jpg'],
            ['GovTech Lab', 'espacios/govtech-lab.jpg'],
            ['Industrias creativas', 'espacios/industrias-creativas.jpg'],
          ].map(([nombre, archivo]) => (
            <article key={nombre} className="card transition-shadow hover:shadow-md">
              <div className="flex aspect-[16/9] items-center justify-center rounded-lg bg-section text-center text-xs text-mute">
                Falta imagen: public/assets/{archivo}
              </div>
              <h3 className="mt-3">{nombre}</h3>
            </article>
          ))}
        </div>
      </section>

      <section className="panel flex flex-wrap items-center justify-between gap-3">
        <p className="font-semibold">Reserva tu bloque en pocos pasos.</p>
        <Link href={perfil ? '/reservas' : '/registro'} className="btn">
          Reservar
        </Link>
      </section>
    </div>
  );
}
