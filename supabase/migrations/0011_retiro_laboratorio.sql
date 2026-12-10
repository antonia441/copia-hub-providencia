begin;

alter table public.reservations
  add column if not exists motivo_revision text,
  add column if not exists retiro_inicio timestamptz,
  add column if not exists retiro_fin timestamptz;

alter table public.reservations
  drop constraint if exists reservations_retiro_valido;
alter table public.reservations
  add constraint reservations_retiro_valido check (
    (retiro_inicio is null and retiro_fin is null)
    or (retiro_inicio is not null and retiro_fin is not null and retiro_fin > retiro_inicio)
  );

create or replace function public.resolver_reserva(
  p_id bigint,
  p_aprobar boolean,
  p_minutos integer,
  p_motivo text,
  p_retiro_inicio timestamptz default null,
  p_retiro_fin timestamptz default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  reserva public.reservations%rowtype;
  administrador text;
  resultado text;
begin
  select nombre_completo into administrador
  from public.profiles
  where id = auth.uid() and role = 'admin' and activo;
  if not found then
    raise exception 'Acción reservada para administración';
  end if;

  select * into reserva
  from public.reservations
  where id = p_id
  for update;
  if not found or reserva.estado <> 'pendiente_aprobacion' then
    raise exception 'La solicitud ya fue resuelta o no existe';
  end if;

  if p_aprobar and reserva.inicio <= now() then
    raise exception 'El horario reservado ya comenzó';
  end if;

  if p_aprobar then
    if reserva.archivo_ruta is not null then
      if p_minutos is null or p_minutos not between 1 and 10080 then
        raise exception 'Ingresa una duración estimada válida';
      end if;
      if p_retiro_inicio is null or p_retiro_fin is null or p_retiro_fin <= p_retiro_inicio then
        raise exception 'Indica el horario disponible para retirar el trabajo';
      end if;
      if not exists (
        select 1
        from storage.objects o
        where o.bucket_id = 'archivos-reservas'
          and o.name = reserva.archivo_ruta
      ) then
        raise exception 'El archivo de la solicitud no está disponible';
      end if;
    end if;
  else
    p_minutos := null;
    p_retiro_inicio := null;
    p_retiro_fin := null;
  end if;

  resultado := case when p_aprobar then 'confirmada' else 'rechazada' end;
  update public.reservations
  set estado = resultado,
      minutos_aprobados = p_minutos,
      motivo_revision = nullif(left(btrim(p_motivo), 500), ''),
      retiro_inicio = p_retiro_inicio,
      retiro_fin = p_retiro_fin,
      updated_at = now()
  where id = p_id;

  insert into public.reservation_events (reservation_id, evento, actor, detalle)
  values (
    p_id,
    resultado,
    administrador,
    case
      when p_aprobar and p_retiro_inicio is not null
        then format('Retiro habilitado: %s a %s', p_retiro_inicio, p_retiro_fin)
      else nullif(left(btrim(p_motivo), 500), '')
    end
  );
end $$;

revoke all on function public.resolver_reserva(bigint, boolean, integer, text, timestamptz, timestamptz)
from public, anon;
grant execute on function public.resolver_reserva(bigint, boolean, integer, text, timestamptz, timestamptz)
to authenticated;

commit;
