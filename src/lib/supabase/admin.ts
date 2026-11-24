import { createClient } from '@supabase/supabase-js';

/** Cliente exclusivo de servidor para acciones autenticadas de administración. */
export function createSupabaseAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error('Falta configurar SUPABASE_SERVICE_ROLE_KEY en el servidor.');
  return createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
}
