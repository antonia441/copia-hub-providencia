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
  role: 'user' | 'admin';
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

export async function requireUser(): Promise<{
  user: User;
  perfil: Perfil;
}> {
  const { user, perfil } = await getPerfil();
  if (!user) redirect('/login');
  if (!perfil) redirect('/registro');
  return { user, perfil };
}

export async function requireAdmin(): Promise<{
  user: User;
  perfil: Perfil;
}> {
  const { user, perfil } = await getPerfil();
  if (!user) redirect('/login');
  if (!perfil || perfil.role !== 'admin') redirect('/mis-reservas');
  return { user, perfil };
}

/** Segundos de check-in configurables (demo 20 · real 900). */
export function checkinTimeoutSegundos(): number {
  const n = Number(process.env.CHECKIN_TIMEOUT_SECONDS ?? '900');
  if (!Number.isFinite(n) || n < 1) return 900;
  return Math.min(n, 86400);
}
