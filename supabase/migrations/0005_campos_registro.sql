-- ============================================================================
-- Etapa (b): edad y origen del usuario en perfiles y reservas
-- Ejecutar después de 0004
-- ============================================================================

alter table public.profiles add column if not exists edad integer;
alter table public.profiles add column if not exists como_supo_hub text;
alter table public.profiles add column if not exists como_supo_otro text;

alter table public.reservations add column if not exists edad integer;
alter table public.reservations add column if not exists como_supo_hub text;
alter table public.reservations add column if not exists como_supo_otro text;

-- Trigger de alta: copia también los campos nuevos
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles
    (id, rut, nombre_completo, correo, comuna, actividad_providencia, celular,
     ocupacion, genero, edad, como_supo_hub, como_supo_otro)
  values
    (new.id,
     coalesce(new.raw_user_meta_data ->> 'rut', ''),
     coalesce(new.raw_user_meta_data ->> 'nombre_completo', ''),
     coalesce(new.email, ''),
     coalesce(new.raw_user_meta_data ->> 'comuna', ''),
     coalesce(new.raw_user_meta_data ->> 'actividad_providencia', ''),
     coalesce(new.raw_user_meta_data ->> 'celular', ''),
     coalesce(new.raw_user_meta_data ->> 'ocupacion', ''),
     coalesce(new.raw_user_meta_data ->> 'genero', ''),
     nullif(btrim(coalesce(new.raw_user_meta_data ->> 'edad', '')), '')::integer,
     coalesce(new.raw_user_meta_data ->> 'como_supo_hub', ''),
     coalesce(new.raw_user_meta_data ->> 'como_supo_otro', ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

-- Reemplena cuentas creadas antes de este cambio
update public.profiles p
set edad = nullif(btrim(coalesce(u.raw_user_meta_data ->> 'edad', '')), '')::integer,
    como_supo_hub = coalesce(u.raw_user_meta_data ->> 'como_supo_hub', p.como_supo_hub),
    como_supo_otro = coalesce(u.raw_user_meta_data ->> 'como_supo_otro', p.como_supo_otro)
from auth.users u
where u.id = p.id
  and (u.raw_user_meta_data ->> 'edad' is not null
       or u.raw_user_meta_data ->> 'como_supo_hub' is not null);
