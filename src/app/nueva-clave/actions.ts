'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { getPerfil } from '@/lib/auth';
import { createSupabaseServer } from '@/lib/supabase/server';
import type { EstadoForm } from '@/app/auth/actions';

export async function fijarNuevaClave(
  _prev: EstadoForm,
  formData: FormData,
): Promise<EstadoForm> {
  const { user, perfil } = await getPerfil();
  if (!user) redirect('/login');

  const actual = String(formData.get('actual') ?? '');
  const nueva = String(formData.get('nueva') ?? '');
  const confirmar = String(formData.get('confirmar') ?? '');
  const modoLibre = perfil?.debe_cambiar_password === true || formData.get('modo_libre') === '1';

  if (nueva.length < 8) return { error: 'La contraseña debe tener al menos 8 caracteres.' };
  if (nueva !== confirmar) return { error: 'Las contraseñas no coinciden.' };

  const supabase = await createSupabaseServer();

  // Si no es un cambio obligatorio ni viene del enlace de recuperación, pedimos la actual.
  if (!modoLibre) {
    const { error } = await supabase.auth.signInWithPassword({
      email: user.email ?? '',
      password: actual,
    });
    if (error) return { error: 'La contraseña actual no es correcta.' };
  }

  const { error } = await supabase.auth.updateUser({ password: nueva });
  if (error) return { error: 'No se pudo actualizar la contraseña. ' + error.message };

  if (perfil) {
    await supabase.from('profiles').update({ debe_cambiar_password: false }).eq('id', perfil.id);
  }
  revalidatePath('/');
  redirect(perfil?.role === 'admin' ? '/admin' : '/reservas');
}
