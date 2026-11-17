import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { createSupabaseServer } from '@/lib/supabase/server';
import { leerFiltros } from '@/lib/filtros-admin';
import { consultarReservas } from '@/lib/consultas-admin';
import { fechaHoraTexto, hh } from '@/lib/tiempo';
import { ETIQUETAS_ESTADO, type EstadoReserva } from '@/lib/constantes';
import type { ReservaConEspacio } from '@/lib/reservas';

function csv(valor: unknown): string {
  const s = valor === null || valor === undefined ? '' : String(valor);
  if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export async function GET(req: Request) {
  await requireAdmin();
  const url = new URL(req.url);
  const filtros = leerFiltros(url.searchParams);

  const supabase = await createSupabaseServer();
  const filas = (await consultarReservas(supabase, filtros, 5000)) as unknown as ReservaConEspacio[];

  const cabecera = [
    'ID', 'Fecha inicio', 'Hora inicio', 'Fecha término', 'Hora término', 'Estado',
    'Espacio', 'RUT', 'Nombre completo', 'Correo', 'Comuna', 'Actividad en Providencia',
    'Celular', 'Ocupación', 'Género', 'Edad', 'Cómo supo del Hub', 'Acepta datos', 'Acepta imagen', 'Acepta responsabilidad',
    'Fecha aceptación legal', 'Versión legal', 'Check-in', 'Check-out', 'Cancelada', 'Creada',
  ];

  const lineas = filas.map((r) =>
    [
      r.id,
      fechaHoraTexto(r.inicio).split(' · ')[0],
      hh(r.inicio),
      fechaHoraTexto(r.fin).split(' · ')[0],
      hh(r.fin),
      ETIQUETAS_ESTADO[r.estado as EstadoReserva],
      r.spaces?.nombre ?? '',
      r.rut,
      r.nombre_completo,
      r.correo,
      r.comuna,
      r.actividad_providencia,
      r.celular,
      r.ocupacion,
      r.genero,
      r.edad,
      r.como_supo_hub === 'otro' ? r.como_supo_otro : r.como_supo_hub,
      r.acepta_datos ? 'Sí' : 'No',
      r.acepta_imagen ? 'Sí' : 'No',
      r.acepta_responsabilidad ? 'Sí' : 'No',
      r.aceptado_at ? fechaHoraTexto(r.aceptado_at) : '',
      r.legal_version,
      r.checkin_at ? fechaHoraTexto(r.checkin_at) : '',
      r.checkout_at ? fechaHoraTexto(r.checkout_at) : '',
      r.cancelada_at ? fechaHoraTexto(r.cancelada_at) : '',
      fechaHoraTexto(r.created_at),
    ].map(csv).join(','),
  );

  const contenido = '\uFEFF' + [cabecera.map(csv).join(','), ...lineas].join('\r\n');
  const nombre = `reservas-hub-providencia-${new Date().toISOString().slice(0, 10)}.csv`;

  return new NextResponse(contenido, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${nombre}"`,
      'Cache-Control': 'no-store',
    },
  });
}
