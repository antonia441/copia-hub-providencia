import { createSupabaseServer } from '@/lib/supabase/server';

async function leerClave(clave: string): Promise<string | null> {
  const supabase = await createSupabaseServer();
  const { data } = await supabase.rpc('obtener_setting', { p_clave: clave });
  return (data as string | null) ?? null;
}

function valido(n: number): number {
  return Number.isFinite(n) && n >= 1 ? Math.min(n, 86400) : 900;
}

/** Segundos de check-in: settings de BD, si no la variable de entorno. */
export async function checkinTimeoutSegundos(): Promise<number> {
  try {
    const v = await leerClave('checkin_timeout_seconds');
    if (v !== null) return valido(Number(v));
  } catch {
    /* sin settings todavía */
  }
  return valido(Number(process.env.CHECKIN_TIMEOUT_SECONDS ?? '900'));
}

export async function checkoutGraceMinutos(): Promise<number> {
  try {
    const v = await leerClave('checkout_grace_minutes');
    if (v !== null) return Math.max(0, Number(v) || 0);
  } catch {
    /* sin settings */
  }
  return Math.max(0, Number(process.env.CHECKOUT_GRACE_MINUTES ?? '5') || 0);
}

export async function approvalWindowHoras(): Promise<number> {
  try {
    const v = await leerClave('approval_window_hours');
    if (v !== null) return Math.max(1, Number(v) || 24);
  } catch {
    /* sin settings */
  }
  return Math.max(1, Number(process.env.APPROVAL_WINDOW_HOURS ?? '24') || 24);
}

export async function modoDemo(): Promise<boolean> {
  try {
    const v = await leerClave('modo_demo');
    if (v !== null) return v === 'true';
  } catch {
    /* sin settings */
  }
  return false;
}

export async function limiteHorasSemanalesGlobal(): Promise<number> {
  try {
    const v = await leerClave('limite_horas_semanal_global');
    if (v !== null && Number.isFinite(Number(v)) && Number(v) >= 0) return Number(v);
  } catch {
    /* migration not applied yet */
  }
  return 15;
}
