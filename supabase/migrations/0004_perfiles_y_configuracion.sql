-- ============================================================================
-- Evolución del esquema: campos nuevos, límites, estados, settings
-- Ejecutar después de 0001, 0002 y 0003
-- ============================================================================

-- ---------- Perfiles: campos nuevos ----------
alter table public.profiles add column if not exists edad integer;
alter table public.profiles add column if not exists como_supo_hub text;
alter table public.profiles add column if not exists como_supo_otro text;
alter table public.profiles add column if not exists activo boolean not null default true;
alter table public.profiles add column if not exists creada_por_admin boolean not null default false;
alter table public.profiles add column if not exists creada_por uuid references public.profiles (id);
alter table public.profiles add column if not exists debe_cambiar_password boolean not null default false;

alter table public.profiles drop constraint if exists profiles_edad_rango;
alter table public.profiles add constraint profiles_edad_rango check (edad is null or (edad >= 1 and edad <= 120));

-- ---------- Espacios: descripción, reglas y límites ----------
alter table public.spaces add column if not exists descripcion text;
alter table public.spaces add column if not exists reglas text;
alter table public.spaces add column if not exists max_horas_reserva integer;
alter table public.spaces add column if not exists requiere_aprobacion boolean not null default false;

alter table public.spaces drop constraint if exists spaces_max_horas_rango;
alter table public.spaces add constraint spaces_max_horas_rango
  check (max_horas_reserva is null or (max_horas_reserva >= 1 and max_horas_reserva <= 24));

update public.spaces set max_horas_reserva =
  case tipo when 'cowork' then 4 when 'sala' then 2 else 6 end
where max_horas_reserva is null;

-- Espacios de charlas y actividades requieren aprobación
update public.spaces set requiere_aprobacion = true
where nombre ilike '%charla%' or nombre ilike '%actividad%';

-- ---------- Reservas: estados y registro por admin ----------
alter table public.reservations add column if not exists registrado_por_admin_id uuid references public.profiles (id);
alter table public.reservations add column if not exists registrado_medio text;
alter table public.reservations add column if not exists checkout_automatico boolean not null default false;

alter table public.reservations drop constraint if exists reservations_estado_check;
alter table public.reservations add constraint reservations_estado_check check (estado in (
  'pendiente_aprobacion', 'confirmada', 'checkin', 'en_uso', 'expirada',
  'cancelada', 'rechazada', 'finalizada', 'checkout_automatico'
));

-- El constraint de solapamiento debe incluir las reservas pendientes de aprobación
alter table public.reservations drop constraint if exists reservas_sin_solape_excl;
alter table public.reservations add constraint reservas_sin_solape_excl
  exclude using gist (space_id with =, tstzrange(inicio, fin) with &&)
  where (estado in ('pendiente_aprobacion', 'confirmada', 'checkin', 'en_uso'));

-- ---------- Settings (configuración editable por admin) ----------
create table if not exists public.settings (
  clave text primary key,
  valor text not null
);

insert into public.settings (clave, valor) values
  ('checkin_timeout_seconds', '900'),
  ('checkout_grace_minutes', '5'),
  ('approval_window_hours', '24'),
  ('modo_demo', 'false')
on conflict (clave) do nothing;

create or replace function public.obtener_setting(p_clave text)
returns text
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v text;
begin
  select valor into v from public.settings where clave = p_clave;
  return v;
end;
$$;

revoke execute on function public.obtener_setting(text) from anon;
grant execute on function public.obtener_setting(text) to authenticated;

alter table public.settings enable row level security;
drop policy if exists "settings: leer autenticados" on public.settings;
drop policy if exists "settings: admin modifica" on public.settings;
create policy "settings: leer autenticados" on public.settings
  for select to authenticated using (true);
create policy "settings: admin modifica" on public.settings
  for all to authenticated
  using (public.es_admin(auth.uid()))
  with check (public.es_admin(auth.uid()));

-- ---------- Seguridad de activo y rol ----------
create or replace function public.proteger_roles()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
declare
  actor_rol text;
begin
  if new.role is distinct from old.role or new.activo is distinct from old.activo then
    if auth.uid() is null then
      return new;                       -- SQL Editor / dashboard
    end if;
    select role into actor_rol from public.profiles where id = auth.uid();
    if actor_rol is distinct from 'admin' then
      raise exception 'No tienes permiso para cambiar roles o el estado de la cuenta';
    end if;
    if old.id = auth.uid() and new.role is distinct from old.role then
      raise exception 'Un administrador no puede cambiar su propio rol';
    end if;
  end if;
  return new;
end;
$$;

-- Un usuario no puede activarse ni desactivarse a sí mismo vía RLS
drop policy if exists "perfiles: actualizar propio" on public.profiles;
create policy "perfiles: actualizar propio" on public.profiles
  for update to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Reservas: permitir crear pendientes de aprobación
drop policy if exists "reservas: crear propia" on public.reservations;
create policy "reservas: crear propia" on public.reservations
  for insert to authenticated
  with check (user_id = auth.uid() and estado in ('confirmada', 'pendiente', 'pendiente_aprobacion'));

-- El registro automático libera también las reservas pendientes de aprobación vencidas
create or replace function public.marcar_expiradas(timeout_segundos integer default 900)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  n integer;
begin
  if timeout_segundos is null or timeout_segundos < 1 or timeout_segundos > 86400 then
    raise exception 'timeout_segundos inválido';
  end if;
  with vencidas as (
    update public.reservations r
       set estado = 'expirada', updated_at = now()
     where r.estado = 'confirmada'
       and r.inicio + make_interval(secs => timeout_segundos) < now()
     returning r.id
  )
  insert into public.reservation_events (reservation_id, evento, actor, detalle)
  select id, 'expirada', 'Sistema', 'Sin check-in en el plazo; cupo liberado' from vencidas;
  get diagnostics n = row_count;
  return n;
end;
$$;
