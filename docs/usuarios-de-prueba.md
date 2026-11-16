# Usuarios de prueba (solo para testear)

| Rol | Correo | Contraseña |
|---|---|---|
| Admin | admin@admin.com | 123456 |
| Usuario | usuario@usuario.com | 123456 |

Ya creé ambas cuentas en Supabase Auth (con RUT de prueba `11.111.111-1` y `22.222.222-2`). Faltan estos pasos, en orden.

## 1. Ejecutar las migraciones (si no lo has hecho)

En **Supabase → SQL Editor**, pega y ejecuta:

1. `supabase/migrations/0001_init.sql`
2. `supabase/migrations/0002_storage_espacios.sql`

Hoy la tabla `profiles` no existe en tu proyecto, por eso se crearon las cuentas sin perfil.

## 2. Crear los perfiles de prueba y confirmar los correos

Ejecuta esto en el SQL Editor:

```sql
-- Crea los perfiles a partir de los datos guardados en Auth
insert into public.profiles
  (id, rut, nombre_completo, correo, comuna, actividad_providencia, celular, ocupacion, genero)
select
  u.id,
  u.raw_user_meta_data ->> 'rut',
  u.raw_user_meta_data ->> 'nombre_completo',
  u.email,
  u.raw_user_meta_data ->> 'comuna',
  u.raw_user_meta_data ->> 'actividad_providencia',
  u.raw_user_meta_data ->> 'celular',
  u.raw_user_meta_data ->> 'ocupacion',
  u.raw_user_meta_data ->> 'genero'
from auth.users u
where u.email in ('admin@admin.com', 'usuario@usuario.com')
on conflict (id) do nothing;

-- Marca los correos como confirmados para poder entrar sin enlace de verificación
update auth.users
set email_confirmed_at = coalesce(email_confirmed_at, now())
where email in ('admin@admin.com', 'usuario@usuario.com');

-- Convierte la cuenta de prueba en administrador
update public.profiles set role = 'admin' where correo = 'admin@admin.com';
```

## 3. Probar

1. Abre la app (local con `npm run dev` o en Vercel).
2. Entra con `usuario@usuario.com` / `123456`: debe llevarte a **Reservar**, y no debe ver **Administración**.
3. Entra con `admin@admin.com` / `123456`: debe llevarte a **Administración**.
4. Intenta abrir `/admin` con la cuenta de usuario: debe redirigir a **Mis reservas**.

Si el login falla con "Debes confirmar tu correo", vuelve a ejecutar el bloque `update auth.users ...` o desactiva la confirmación en **Authentication → Providers → Email → Confirm email**.

## 4. Limpiar antes de producción

Elimina estas cuentas en **Authentication → Users** (y sus perfiles se borran por la cascada) cuando termines las pruebas.
