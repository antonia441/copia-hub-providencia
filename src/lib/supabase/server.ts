import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

function createPreviewClient(): ReturnType<typeof createServerClient> {
  const datosPorTabla: Record<string, unknown[]> = {
    spaces: [
      {
        id: 1,
        nombre: 'Sala de reuniones 1',
        tipo: 'sala',
        piso: 'Piso 1',
        capacidad: 8,
        descripcion: 'Sala equipada para reuniones pequeñas.',
        reglas: null,
        imagen_url: null,
        activo: true,
        max_bloques: 1,
        max_horas_reserva: 3,
        requiere_aprobacion: false,
        requiere_archivo: false,
      },
      {
        id: 2,
        nombre: 'Sala de reuniones 2',
        tipo: 'sala',
        piso: 'Piso 1',
        capacidad: 6,
        descripcion: 'Sala equipada para reuniones pequeñas.',
        reglas: null,
        imagen_url: null,
        activo: true,
        max_bloques: 1,
        max_horas_reserva: 3,
        requiere_aprobacion: false,
        requiere_archivo: false,
      },
      {
        id: 3,
        nombre: 'Cowork',
        tipo: 'cowork',
        piso: 'Piso 1',
        capacidad: 52,
        descripcion: 'Puestos de trabajo compartidos con enchufes y wifi.',
        reglas: null,
        imagen_url: null,
        activo: true,
        max_bloques: 1,
        max_horas_reserva: 4,
        requiere_aprobacion: false,
        requiere_archivo: false,
      },
      {
        id: 4,
        nombre: 'Espacio para charlas y actividades',
        tipo: 'otro',
        piso: 'Piso 1',
        capacidad: 40,
        descripcion: 'Salón multipropósito para charlas y actividades.',
        reglas: null,
        imagen_url: null,
        activo: true,
        max_bloques: 1,
        max_horas_reserva: 6,
        requiere_aprobacion: true,
        requiere_archivo: false,
      },
      {
        id: 5,
        nombre: 'Espacio de prototipado',
        tipo: 'otro',
        piso: 'Piso 2',
        capacidad: 10,
        descripcion: 'Mesa amplia para prototipar con materiales.',
        reglas: null,
        imagen_url: null,
        activo: true,
        max_bloques: 3,
        max_horas_reserva: 6,
        requiere_aprobacion: false,
        requiere_archivo: true,
      },
      {
        id: 6,
        nombre: 'GovTech Lab',
        tipo: 'otro',
        piso: 'Piso 2',
        capacidad: 8,
        descripcion: 'Laboratorio de gobierno digital y datos.',
        reglas: null,
        imagen_url: null,
        activo: true,
        max_bloques: 1,
        max_horas_reserva: 6,
        requiere_aprobacion: false,
        requiere_archivo: false,
      },
      {
        id: 7,
        nombre: 'Sala de industrias creativas',
        tipo: 'otro',
        piso: 'Piso -1',
        capacidad: 10,
        descripcion: 'Sala para actividades creativas.',
        reglas: null,
        imagen_url: null,
        activo: true,
        max_bloques: 1,
        max_horas_reserva: 6,
        requiere_aprobacion: false,
        requiere_archivo: false,
      },
      {
        id: 8,
        nombre: 'Residencia Hub',
        tipo: 'cowork',
        piso: 'Hub Providencia',
        capacidad: 1,
        descripcion: 'Espacio exclusivo para cuentas habilitadas por administración.',
        reglas: 'La habilitación debe estar vigente.',
        imagen_url: null,
        activo: true,
        max_bloques: 15,
        max_horas_reserva: 15,
        requiere_aprobacion: false,
        requiere_archivo: false,
        solo_residentes: true,
      },
    ],
    legal_texts: [
      { clave: 'datos_personales', version: '1.0', texto: 'Autorizo el tratamiento de mis datos para gestionar la reserva.', vigente: true },
      { clave: 'uso_imagen', version: '1.0', texto: 'Acepto el uso de imágenes tomadas durante actividades del Hub.', vigente: true },
      { clave: 'responsabilidad', version: '1.0', texto: 'Me comprometo a cuidar los espacios y cumplir las reglas.', vigente: true },
    ],
    reservations: [],
  };

  function crearConsulta(datos: unknown[]) {
    const respuesta = { data: datos, error: null };
    const consulta: Record<string, unknown> = new Proxy(
      (() => undefined) as unknown as Record<string, unknown>,
      {
        get(_target, propiedad) {
          if (propiedad === 'then') {
            return (resolve: (valor: typeof respuesta) => void) => resolve(respuesta);
          }
          return consulta;
        },
        apply() {
          return consulta;
        },
      },
    );
    return consulta;
  }

  return {
    rpc: async (nombre: string) => {
      if (nombre !== 'ocupacion_espacios') {
        return { data: null, error: null };
      }

      const dia = new Date();
      dia.setDate(dia.getDate() + 1);
      dia.setUTCHours(11, 30, 0, 0);
      const ocupacionCowork = Array.from({ length: 19 }, (_, bloque) =>
        Array.from({ length: 52 }, (_, puesto) => {
          const inicio = new Date(dia.getTime() + bloque * 30 * 60 * 1000);
          return {
            space_id: 3,
            inicio: inicio.toISOString(),
            fin: new Date(inicio.getTime() + 30 * 60 * 1000).toISOString(),
            estado: 'confirmada',
            es_mia: false,
            id: bloque * 52 + puesto + 1,
          };
        }),
      ).flat();

      return { data: ocupacionCowork, error: null };
    },
    from: (tabla: string) => crearConsulta(datosPorTabla[tabla] ?? []),
    auth: {
      getUser: async () => ({ data: { user: null }, error: null }),
      signOut: async () => ({ error: null }),
      signInWithPassword: async () => ({ data: null, error: null }),
      updateUser: async () => ({ data: null, error: null }),
    },
  } as unknown as ReturnType<typeof createServerClient>;
}

/** Cliente Supabase para Server Components, Server Actions y Route Handlers. */
export async function createSupabaseServer() {
  if (
    process.env.NODE_ENV === 'development' &&
    process.env.NEXT_PUBLIC_PREVIEW_AUTH === '1'
  ) {
    return createPreviewClient();
  }

  const cookieStore = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(items) {
          items.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        },
      },
    },
  );
}
