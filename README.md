# Hub Providencia · Sistema de gestión de reservas

Next.js (App Router) + TypeScript + Tailwind + Supabase (Auth, Postgres, RLS, Storage). Despliegue en Vercel.

## 1. Crear el proyecto Supabase

1. Crea un proyecto en https://supabase.com (región cercana).
2. **Project Settings → API**: copia la *Project URL* y la *anon/publishable key*.
3. **Authentication → Providers**: email + contraseña habilitado. Si activas la confirmación por correo, el registro mostrará el aviso correspondiente.

## 2. Migraciones

En **SQL Editor → New query**, ejecuta en este orden, pegando el archivo completo:

1. `supabase/migrations/0001_init.sql` (tablas, triggers, RLS, reglas de horario, espacios y textos legales)
2. `supabase/migrations/0002_storage_espacios.sql` (bucket de imágenes)
3. `supabase/migrations/0003_eventos.sql`
4. `supabase/migrations/0004_perfiles_y_configuracion.sql`
5. `supabase/migrations/0005_campos_registro.sql`
6. `supabase/migrations/0006_inicio_y_aprobaciones.sql`
7. `supabase/migrations/0007_residencia_cupos_solicitudes.sql` (residencia temporal, límites semanales/mensuales y aprobación de solicitudes de eventos)

> `schema.sql` e `index.html` son el prototipo anterior, conservados solo como referencia. No los ejecutes.

## 3. Variables de entorno

Copia `.env.example` a `.env.local` y completa:

| Variable | Descripción |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | URL del proyecto |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Clave pública (anon) |
| `CHECKIN_TIMEOUT_SECONDS` | `20` demo · `900` real (15 min) |
| `NEXT_PUBLIC_TZ` | `America/Santiago` |
| `CRON_SECRET` | Secreto para `/api/cron/expirar` (opcional) |

La clave `service_role` **no** se usa: toda la seguridad va por RLS.

## 4. Crear el primer administrador

Regístrate desde la app con tu correo. Luego, en **SQL Editor**:

```sql
update public.profiles set role = 'admin' where correo = 'tu@correo.cl';
```

Solo otro administrador puede cambiar roles desde **Administración → Usuarios**, y nadie puede cambiarse el rol a sí mismo (bloqueado por trigger en la BD). Un usuario normal no puede escribir `role` (RLS + trigger).

## 5. Ejecutar localmente

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # verificación de build
npm run lint
```

## 6. Expiración por falta de check-in

Las reservas confirmadas cuyo `inicio + CHECKIN_TIMEOUT_SECONDS` ya pasó se marcan `expirada` automáticamente cada vez que alguien carga reservas (función `marcar_expiradas`). Para liberar también sin tráfico, programa un cron que llame a `GET /api/cron/expirar` (con `Authorization: Bearer $CRON_SECRET` si lo configuras en el POST).

## 7. Desplegar en Vercel

1. Importa el repositorio en Vercel (framework: Next.js).
2. **Settings → Environment Variables**: agrega las variables de la tabla anterior (las `NEXT_PUBLIC_*` también en Production).
3. Deploy. En Supabase → **Authentication → URL Configuration**, agrega la URL de Vercel como *Site URL* y en *Redirect URLs*.

## Reglas implementadas

- Horario: lunes a jueves 08:30–18:00, viernes 08:30–17:00, sábado y domingo cerrado. Validado en UI, en servidor y en BD (trigger `validar_horario_reserva`, zona America/Santiago).
- Sin doble reserva: constraint de exclusión GiST sobre `(space_id, tstzrange(inicio, fin))` para estados activos.
- Tres declaraciones obligatorias por reserva: `CHECK` en BD (`acepta_datos and acepta_imagen and acepta_responsabilidad`) y versión legal guardada (`legal_texts`).
- Snapshot del perfil en cada reserva (`snapshot` JSONB + columnas planas para filtros).
- Residencia temporal asignable desde Administración → Usuarios, con espacio y período; topes personales de horas por semana/mes validados también en Postgres.
- Solicitudes de eventos externas: quedan pendientes, no bloquean disponibilidad hasta la aprobación administrativa y registran asistencia de inscritos desde el panel.

## Pendiente / próximas mejoras

- Toggle de modo demo (`CHECKIN_TIMEOUT_SECONDS`) desde el panel admin: hoy se controla por variable de entorno.
- Imágenes de espacios: colocar los archivos en `public/assets/espacios/` o subirlos desde Administración → Espacios.
- Animaciones con Framer Motion y skeletons de carga (hoy: CSS y transiciones).
- Exportación en formato `.xlsx` nativo (hoy CSV compatible con Excel, con BOM UTF‑8).
