import { redirect } from 'next/navigation';
import type { User } from '@supabase/supabase-js';
import { createSupabaseServer } from '@/lib/supabase/server';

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


