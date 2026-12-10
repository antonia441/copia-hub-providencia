'use server';

import { redirect } from 'next/navigation';
import { cookies, headers } from 'next/headers';
import { createSupabaseServer } from '@/lib/supabase/server';
import { validarPerfil, type DatosPerfil } from '@/lib/validacion';
import {
  PREVIEW_COOKIE,
  PREVIEW_ADMIN_CREDENTIALS,
  PREVIEW_CREDENTIALS,
} from '@/lib/preview';

export interface EstadoForm {
  error?: string;
  aviso?: string;
  valores?: Record<string, string>;
  errores?: Record<string, string>;
}

function mensajeSupabase(msg: string): string {
  const m = msg.toLowerCase();
  if (m.includes('invalid login credentials')) return 'Correo o contraseña incorrectos.';
  if (m.includes('email not confirmed')) return 'Debes confirmar tu correo antes de entrar.';
  if (m.includes('already registered') || m.includes('user already'))
    return 'Ya existe una cuenta con ese correo. Inicia sesión.';
  if (m.includes('profiles_rut_key') || m.includes('rut'))
    return 'Ya hay una cuenta registrada con ese RUT.';
  if (m.includes('profiles_correo_key')) return 'Ya hay una cuenta con ese correo.';
  if (m.includes('password')) return 'La contraseña no cumple los requisitos.';
  return 'No se pudo completar la operación. Inténtalo nuevamente.';
}

export async function login(
  _prev: EstadoForm,
  formData: FormData,
): Promise<EstadoForm> {
  const correo = String(formData.get('correo') ?? '').trim().toLowerCase();
  const password = String(formData.get('password') ?? '');
  if (!correo || !password) {
    return { error: 'Ingresa tu correo y contraseña.' };
  }

  if (
    process.env.NODE_ENV === 'development' &&
    process.env.NEXT_PUBLIC_PREVIEW_AUTH === '1'
  ) {
    const esUsuarioDemo =
      correo === PREVIEW_CREDENTIALS.correo &&
      password === PREVIEW_CREDENTIALS.password;
    const esAdminDemo =
      correo === PREVIEW_ADMIN_CREDENTIALS.correo &&
      password === PREVIEW_ADMIN_CREDENTIALS.password;

    if (!esUsuarioDemo && !esAdminDemo) {
      return { error: 'Credenciales de demostración incorrectas.' };
    }

    const cookieStore = await cookies();
    cookieStore.set(PREVIEW_COOKIE, esAdminDemo ? 'admin' : '1', {
      httpOnly: true,
      sameSite: 'lax',
      secure: false,
      maxAge: 60 * 60 * 8,
      path: '/',
    });
    redirect(esAdminDemo ? '/admin' : '/reservas');
  }

  const supabase = await createSupabaseServer();
  const { error } = await supabase.auth.signInWithPassword({ email: correo, password });
  if (error) return { error: mensajeSupabase(error.message) };

  const {
    data: { user },
  } = await supabase.auth.getUser();
  let rol = 'user';
  if (user) {
    const { data: perfil } = await supabase
      .from('profiles')
      .select('role, activo, debe_cambiar_password')
      .eq('id', user.id)
      .maybeSingle();
    if (perfil && perfil.activo === false) {
      await supabase.auth.signOut();
      return { error: 'Tu cuenta está inhabilitada. Contáctate con el Hub Providencia.' };
    }
    if (perfil?.debe_cambiar_password) {
      redirect('/nueva-clave');
    }
    rol = perfil?.role === 'admin' ? 'admin' : 'user';
  }

  redirect(rol === 'admin' ? '/admin' : '/reservas');
}

export async function register(
  _prev: EstadoForm,
  formData: FormData,
): Promise<EstadoForm> {
  const crudos: Partial<DatosPerfil> & { password?: string; confirmar?: string } = {
    rut: String(formData.get('rut') ?? ''),
    nombre_completo: String(formData.get('nombre_completo') ?? ''),
    correo: String(formData.get('correo') ?? ''),
    comuna: String(formData.get('comuna') ?? ''),
    actividad_providencia: String(formData.get('actividad_providencia') ?? ''),
    celular: String(formData.get('celular') ?? ''),
    ocupacion: String(formData.get('ocupacion') ?? ''),
    genero: String(formData.get('genero') ?? ''),
    edad: String(formData.get('edad') ?? ''),
    como_supo_hub: String(formData.get('como_supo_hub') ?? ''),
    como_supo_otro: String(formData.get('como_supo_otro') ?? ''),
    password: String(formData.get('password') ?? ''),
    confirmar: String(formData.get('confirmar') ?? ''),
  };

  const { errores: erroresPerfil, valores } = validarPerfil(crudos);
  const errores: Record<string, string> = { ...erroresPerfil };
  if ((crudos.password ?? '').length < 8) {
    errores.password = 'La contraseña debe tener al menos 8 caracteres.';
  }
  if (crudos.password !== crudos.confirmar) {
    errores.confirmar = 'Las contraseñas no coinciden.';
  }
  if (Object.keys(errores).length > 0) {
    return { errores, valores: crudos as Record<string, string> };
  }

  const supabase = await createSupabaseServer();
  const { data, error } = await supabase.auth.signUp({
    email: valores.correo,
    password: crudos.password!,
    options: {
      data: {
        rut: valores.rut,
        nombre_completo: valores.nombre_completo,
        comuna: valores.comuna,
        actividad_providencia: valores.actividad_providencia,
        celular: valores.celular,
        ocupacion: valores.ocupacion,
        genero: valores.genero,
        edad: valores.edad,
        como_supo_hub: valores.como_supo_hub,
        como_supo_otro: valores.como_supo_otro,
      },
    },
  });

  if (error) {
    if (error.message.includes('profiles_rut_key') || /rut/i.test(error.message)) {
      return {
        errores: { rut: 'Ya hay una cuenta registrada con ese RUT.' },
        valores: crudos as Record<string, string>,
      };
    }
    if (error.message.includes('profiles_correo_key')) {
      return {
        errores: { correo: 'Ya hay una cuenta con ese correo.' },
        valores: crudos as Record<string, string>,
      };
    }
    return { error: mensajeSupabase(error.message), valores: crudos as Record<string, string> };
  }

  if (data.session) {
    redirect('/reservas');
  }

  return {
    aviso:
      'Cuenta creada. Si te llegará un correo de confirmación, revísalo antes de iniciar sesión; si no, ya puedes entrar.',
  };
}

export async function restablecerPassword(
  _prev: EstadoForm,
  formData: FormData,
): Promise<EstadoForm> {
  const correo = String(formData.get('correo') ?? '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(correo)) {
    return { error: 'Escribe un correo válido.' };
  }
  const h = await headers();
  const origin = h.get('origin') ?? '';
  const supabase = await createSupabaseServer();
  const { error } = await supabase.auth.resetPasswordForEmail(correo, {
    redirectTo: `${origin}/auth/callback?next=/nueva-clave`,
  });
  if (error) return { error: mensajeSupabase(error.message) };
  return {
    aviso: 'Si el correo está registrado, te enviamos un enlace para definir una nueva contraseña.',
  };
}

export async function logout(): Promise<void> {
  if (
    process.env.NODE_ENV === 'development' &&
    process.env.NEXT_PUBLIC_PREVIEW_AUTH === '1'
  ) {
    const cookieStore = await cookies();
    cookieStore.delete(PREVIEW_COOKIE);
    redirect('/login');
  }

  const supabase = await createSupabaseServer();
  await supabase.auth.signOut();
  redirect('/login');
}
