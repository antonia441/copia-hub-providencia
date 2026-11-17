'use server';

import { revalidatePath } from 'next/cache';
import { requireUser } from '@/lib/auth';
import { createSupabaseServer } from '@/lib/supabase/server';
import { validarPerfil, type DatosPerfil } from '@/lib/validacion';
import type { EstadoForm } from '@/app/auth/actions';

export async function actualizarPerfil(
  _prev: EstadoForm,
  formData: FormData,
): Promise<EstadoForm> {
  const { perfil } = await requireUser();

  const crudos: Partial<DatosPerfil> = {
    rut: String(formData.get('rut') ?? ''),
    nombre_completo: String(formData.get('nombre_completo') ?? ''),
    correo: perfil.correo,
    comuna: String(formData.get('comuna') ?? ''),
    actividad_providencia: String(formData.get('actividad_providencia') ?? ''),
    celular: String(formData.get('celular') ?? ''),
    ocupacion: String(formData.get('ocupacion') ?? ''),
    genero: String(formData.get('genero') ?? ''),
    edad: String(formData.get('edad') ?? ''),
    como_supo_hub: String(formData.get('como_supo_hub') ?? ''),
    como_supo_otro: String(formData.get('como_supo_otro') ?? ''),
  };

  const { errores: erroresPerfil, valores } = validarPerfil(crudos);
  const errores: Record<string, string> = { ...erroresPerfil };
  if (Object.keys(errores).length > 0) {
    return { errores, valores: { ...crudos, correo: perfil.correo } as Record<string, string> };
  }

  const supabase = await createSupabaseServer();
  const { error } = await supabase
    .from('profiles')
    .update({
      rut: valores.rut,
      nombre_completo: valores.nombre_completo,
      comuna: valores.comuna,
      actividad_providencia: valores.actividad_providencia,
      celular: valores.celular,
      ocupacion: valores.ocupacion,
      genero: valores.genero,
      edad: Number(valores.edad),
      como_supo_hub: valores.como_supo_hub,
      como_supo_otro:
        valores.como_supo_hub === 'otro' ? valores.como_supo_otro.trim() : null,
    })
    .eq('id', perfil.id);

  if (error) {
    if (error.message.includes('rut_key')) {
      return { errores: { rut: 'Ya hay una cuenta registrada con ese RUT.' }, valores: crudos as Record<string, string> };
    }
    return { error: 'No se pudo guardar el perfil. Inténtalo nuevamente.', valores: crudos as Record<string, string> };
  }

  revalidatePath('/perfil');
  return { aviso: 'Perfil actualizado. Los próximos datos de reserva usarán esta información.' };
}

export async function cambiarPassword(
  _prev: EstadoForm,
  formData: FormData,
): Promise<EstadoForm> {
  const { user } = await requireUser();
  const actual = String(formData.get('actual') ?? '');
  const nueva = String(formData.get('nueva') ?? '');
  const confirmar = String(formData.get('confirmar') ?? '');

  if (!actual || !nueva) return { error: 'Completa los tres campos de contraseña.' };
  if (nueva.length < 8) return { error: 'La nueva contraseña debe tener al menos 8 caracteres.' };
  if (nueva !== confirmar) return { error: 'Las contraseñas nuevas no coinciden.' };

  const supabase = await createSupabaseServer();
  // Verifica que la contraseña actual sea correcta antes de cambiarla.
  const { error: errorLogin } = await supabase.auth.signInWithPassword({
    email: user.email ?? '',
    password: actual,
  });
  if (errorLogin) return { error: 'La contraseña actual no es correcta.' };

  const { error } = await supabase.auth.updateUser({ password: nueva });
  if (error) return { error: 'No se pudo cambiar la contraseña. Inténtalo nuevamente.' };
  return { aviso: 'Contraseña actualizada.' };
}
