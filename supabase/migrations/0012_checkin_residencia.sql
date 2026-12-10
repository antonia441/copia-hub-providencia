begin;

create or replace function public.validar_horario_reserva()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
declare
  local_ini timestamp;
  local_fin timestamp;
  dia integer;
begin
  if exists (
    select 1
    from public.spaces s
    where s.id = new.space_id
      and s.solo_residentes
  ) then
    return new;
  end if;

  local_ini := new.inicio at time zone 'America/Santiago';
  local_fin := new.fin at time zone 'America/Santiago';

  if local_fin <= local_ini then
    raise exception 'La hora de fin debe ser posterior al inicio';
  end if;
  if local_ini::date <> local_fin::date then
    raise exception 'La reserva no puede cruzar la medianoche';
  end if;

  dia := extract(isodow from local_ini);
  if dia not between 1 and 5 then
    raise exception 'El espacio solo abre de lunes a viernes';
  end if;
  if local_ini::time < '08:30' then
    raise exception 'El horario de apertura es 08:30';
  end if;
  if extract(minute from local_ini) not in (0, 30)
    or extract(minute from local_fin) not in (0, 30) then
    raise exception 'Las reservas se hacen en bloques de 30 minutos (en punto o media hora)';
  end if;

  if dia = 5 then
    if local_fin::time > '17:00' then
      raise exception 'Los viernes el cierre es a las 17:00';
    end if;
  elsif local_fin::time > '18:00' then
    raise exception 'El cierre es a las 18:00';
  end if;

  return new;
end $$;

commit;
