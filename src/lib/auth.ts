import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import type { User } from '@supabase/supabase-js';
import { createSupabaseServer } from '@/lib/supabase/server';
import { PREVIEW_COOKIE } from '@/lib/preview';

const PERFIL_PREVIEW: Perfil = {
  id: '00000000-0000-0000-0000-000000000001',
  rut: '12.345.678-5',
  nombre_completo: 'Usuario de prueba',
  correo: 'usuario@preview.local',
  comuna: 'Providencia',
  actividad_providencia: 'trabajo',
  celular: '+56 9 1234 5678',
  ocupacion: 'ingenieria_informatica',
  genero: 'prefiero_no_especificar',
  edad: 30,
  activo: true,
  role: 'user',
  residente: true,
  residente_space_id: 8,
  residente_desde: '2026-01-01',
  residente_hasta: '2027-12-31',
  created_at: '2026-01-01T00:00:00.000Z',
  updated_at: '2026-01-01T00:00:00.000Z',
};

const PERFIL_ADMIN_PREVIEW: Perfil = {
  ...PERFIL_PREVIEW,
  id: '00000000-0000-0000-0000-000000000002',
  rut: '11.111.111-1',
  nombre_completo: 'Administrador de prueba',
  correo: 'admin@admin.com',
  role: 'admin',
  residente: false,
  residente_space_id: null,
  residente_desde: null,
  residente_hasta: null,
};

async function perfilDePreview(): Promise<{ user: User; perfil: Perfil } | null> {
  if (
    process.env.NODE_ENV !== 'development' ||
    process.env.NEXT_PUBLIC_PREVIEW_AUTH !== '1'
  ) {
    return null;
  }

  const cookieStore = await cookies();
  const rolPreview = cookieStore.get(PREVIEW_COOKIE)?.value;
  if (rolPreview !== '1' && rolPreview !== 'admin') return null;
  const perfil = rolPreview === 'admin' ? PERFIL_ADMIN_PREVIEW : PERFIL_PREVIEW;

  return {
    user: {
      id: perfil.id,
      app_metadata: {},
      user_metadata: {},
      aud: 'authenticated',
      created_at: perfil.created_at,
    } as User,
    perfil,
  };
}

export interface Perfil {
  id: string;
  rut: string;
  nombre_completo: string;
  correo: string;
  comuna: string;
  actividad_providencia: string;
  celular: string;
  ocupacion: string;
  genero: string;
  edad?: number | null;
  como_supo_hub?: string | null;
  como_supo_otro?: string | null;
  activo: boolean;
  creada_por_admin?: boolean;
  debe_cambiar_password?: boolean;
  role: 'user' | 'admin';
  residente?: boolean;
  residente_space_id?: number | null;
  residente_desde?: string | null;
  residente_hasta?: string | null;
  limite_horas_semanal?: number | null;
  limite_horas_mensual?: number | null;
  created_at: string;
  updated_at: string;
}

export async function getPerfil(): Promise<{
  user: User | null;
  perfil: Perfil | null;
}> {
  const preview = await perfilDePreview();
  if (preview) return preview;

  const supabase = await createSupabaseServer();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { user: null, perfil: null };

  const { data } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .maybeSingle();

  return { user, perfil: (data as Perfil | null) ?? null };
}

/** Sesión válida sin exigir que el cambio de clave obligatorio ya se hizo. */
async function exigirPerfil(): Promise<{ user: User; perfil: Perfil }> {
  const { user, perfil } = await getPerfil();
  if (!user) redirect('/login');
  if (!perfil) redirect('/registro');
  if (!perfil.activo) redirect('/login?inactivo=1');
  return { user, perfil };
}

export async function requireUser(): Promise<{
  user: User;
  perfil: Perfil;
}> {
  const { user, perfil } = await exigirPerfil();
  if (perfil.debe_cambiar_password) redirect('/nueva-clave');
  return { user, perfil };
}

export async function requireAdmin(): Promise<{
  user: User;
  perfil: Perfil;
}> {
  const { user, perfil } = await exigirPerfil();
  if (perfil.debe_cambiar_password) redirect('/nueva-clave');
  if (perfil.role !== 'admin') redirect('/mis-reservas');
  return { user, perfil };
}


