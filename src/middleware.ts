import { NextResponse, type NextRequest } from 'next/server';
import { createSupabaseMiddleware } from '@/lib/supabase/middleware';
import { PREVIEW_COOKIE } from '@/lib/preview';

const RUTAS_USUARIO = ['/reservas', '/mis-reservas'];
const RUTAS_ADMIN = ['/admin'];

function empiezaCon(ruta: string, prefijos: string[]): boolean {
  return prefijos.some((p) => ruta === p || ruta.startsWith(`${p}/`));
}

/**
 * Protección por rol:
 * - sin sesión y ruta protegida → /login
 * - /admin/* → solo admin (si no, /mis-reservas)
 * - con sesión → fuera de /login y /registro
 * La autoridad final está en los layouts/server components y en RLS.
 */
export async function middleware(request: NextRequest) {
  if (
    process.env.NODE_ENV === 'development' &&
    process.env.NEXT_PUBLIC_PREVIEW_AUTH === '1' &&
    ['1', 'admin'].includes(request.cookies.get(PREVIEW_COOKIE)?.value ?? '')
  ) {
    return NextResponse.next();
  }

  const { client, response } = createSupabaseMiddleware(request);
  const path = request.nextUrl.pathname;

  let user = null;
  try {
    const { data } = await client.auth.getUser();
    user = data.user;
  } catch {
    user = null;
  }

  let role: string | null = null;
  if (user) {
    const { data: perfil } = await client
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .maybeSingle();
    role = (perfil?.role as string | null) ?? null;
  }

  const protegida =
    empiezaCon(path, RUTAS_USUARIO) || empiezaCon(path, RUTAS_ADMIN);

  if (protegida && !user) {
    const url = request.nextUrl.clone();
    url.pathname = '/login';
    url.searchParams.set('redirige', path);
    return NextResponse.redirect(url);
  }

  if (empiezaCon(path, RUTAS_ADMIN) && user && role !== 'admin') {
    const url = request.nextUrl.clone();
    url.pathname = '/mis-reservas';
    url.search = '';
    return NextResponse.redirect(url);
  }

  if (user && (path === '/login' || path === '/registro')) {
    const url = request.nextUrl.clone();
    url.pathname = role === 'admin' ? '/admin' : '/reservas';
    url.search = '';
    return NextResponse.redirect(url);
  }

  return response;
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|assets|favicon.ico|.*\\.(?:png|jpg|jpeg|svg|ico)|api/).*)',
  ],
};
