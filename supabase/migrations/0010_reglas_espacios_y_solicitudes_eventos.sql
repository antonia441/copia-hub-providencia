begin;

update public.spaces
set nombre = 'Laboratorio de impresión'
where lower(nombre) = 'espacio de prototipado';

update public.spaces
set requiere_aprobacion = true
where tipo = 'sala';

update public.spaces
set capacidad = 52
where lower(nombre) = 'cowork';

update public.spaces
set max_horas_reserva = 3
where tipo = 'sala';

alter table public.reservations
  drop constraint if exists reservas_sin_solape_excl;

create or replace function public.validar_aforo_y_solape()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  capacidad_espacio integer;
  reservas_simultaneas integer;
  tipo_espacio text;
begin
  if new.estado not in ('pendiente', 'pendiente_aprobacion', 'confirmada', 'checkin', 'en_uso') then
    return new;
  end if;

  select s.tipo, s.capacidad
  into tipo_espacio, capacidad_espacio
  from public.spaces s
  where s.id = new.space_id;

  if tipo_espacio is null then
    raise exception 'El espacio seleccionado no existe';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(new.space_id::text, 0));

  if tipo_espacio = 'cowork' then
    if exists (
      select 1
      from public.reservations r
      where r.id is distinct from new.id
        and r.user_id = new.user_id
        and r.space_id = new.space_id
        and r.estado in ('pendiente', 'pendiente_aprobacion', 'confirmada', 'checkin', 'en_uso')
        and r.inicio < new.fin
        and r.fin > new.inicio
    ) then
      raise exception 'YA_TIENE_PUESTO: ya tienes un puesto reservado en ese horario';
    end if;

    select count(*)
    into reservas_simultaneas
    from public.reservations r
    where r.id is distinct from new.id
      and r.space_id = new.space_id
      and r.estado in ('pendiente', 'pendiente_aprobacion', 'confirmada', 'checkin', 'en_uso')
      and r.inicio < new.fin
      and r.fin > new.inicio;

    if reservas_simultaneas >= capacidad_espacio then
      raise exception 'COWORK_SIN_PUESTOS: no hay puestos disponibles en ese horario';
    end if;
  elsif exists (
    select 1
    from public.reservations r
    where r.id is distinct from new.id
      and r.space_id = new.space_id
      and r.estado in ('pendiente', 'pendiente_aprobacion', 'confirmada', 'checkin', 'en_uso')
      and r.inicio < new.fin
      and r.fin > new.inicio
  ) then
    raise exception 'El espacio ya está reservado en ese horario';
  end if;

  return new;
end $$;

drop trigger if exists reservas_validar_aforo_y_solape on public.reservations;
create trigger reservas_validar_aforo_y_solape
before insert or update of space_id, inicio, fin, estado
on public.reservations
for each row execute function public.validar_aforo_y_solape();

create or replace function public.validar_checkin_y_checkout()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  if tg_op = 'UPDATE'
    and old.estado = 'confirmada'
    and new.estado = 'checkin'
    and now() < new.inicio - interval '15 minutes' then
    raise exception 'CHECKIN_AUN_NO_DISPONIBLE: el check-in se habilita 15 minutos antes';
  end if;

  if tg_op = 'UPDATE'
    and old.estado = 'checkin'
    and new.estado = 'finalizada'
    and old.checkin_at is null then
    raise exception 'Debes confirmar el check-in antes de hacer check-out';
  end if;

  return new;
end $$;

drop trigger if exists reservas_validar_checkin_y_checkout on public.reservations;
create trigger reservas_validar_checkin_y_checkout
before update of estado, checkin_at, checkout_at
on public.reservations
for each row execute function public.validar_checkin_y_checkout();

create or replace function public.validar_limite_horas_reserva()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  p public.profiles%rowtype;
  limite numeric;
  limite_mensual numeric;
  minutos_usados numeric;
  minutos_mensuales numeric;
  minutos_nuevos numeric;
  inicio_local timestamp;
  rut_key text;
  es_laboratorio boolean;
begin
  if new.estado not in ('pendiente', 'pendiente_aprobacion', 'confirmada', 'checkin', 'en_uso') then
    return new;
  end if;

  select * into p from public.profiles where id = new.user_id;
  if not found then
    raise exception 'No existe el perfil de la cuenta';
  end if;

  select lower(nombre) like '%laboratorio de impresión%'
    or lower(nombre) like '%prototipado%'
    into es_laboratorio
  from public.spaces
  where id = new.space_id;

  if not coalesce(es_laboratorio, false) then
    return new;
  end if;

  rut_key := upper(regexp_replace(p.rut, '[^0-9kK]', '', 'g'));
  perform pg_advisory_xact_lock(hashtextextended(rut_key, 0));

  if new.archivo_ruta is not null and new.estado = 'pendiente_aprobacion' then
    return new;
  end if;

  if tg_op = 'UPDATE'
    and old.estado in ('confirmada', 'checkin', 'en_uso')
    and (old.user_id, old.inicio, old.fin, old.minutos_aprobados)
      is not distinct from (new.user_id, new.inicio, new.fin, new.minutos_aprobados) then
    return new;
  end if;

  select coalesce(p.limite_horas_semanal, nullif(s.valor, '')::numeric, 15)
    into limite
  from public.settings s
  where s.clave = 'limite_horas_semanal_global';
  if limite is null then
    limite := coalesce(p.limite_horas_semanal, 15);
  end if;
  limite_mensual := coalesce(p.limite_horas_mensual, limite * 4);

  minutos_nuevos := coalesce(
    new.minutos_aprobados,
    extract(epoch from (new.fin - new.inicio)) / 60
  );
  inicio_local := new.inicio at time zone 'America/Santiago';

  select coalesce(
    sum(
      coalesce(
        r.minutos_aprobados,
        extract(epoch from (r.fin - r.inicio)) / 60
      )
    ),
    0
  )
    into minutos_usados
  from public.reservations r
  join public.profiles rp on rp.id = r.user_id
  join public.spaces s on s.id = r.space_id
  where upper(regexp_replace(rp.rut, '[^0-9kK]', '', 'g')) = rut_key
    and r.id is distinct from new.id
    and r.estado in (
      'pendiente',
      'pendiente_aprobacion',
      'confirmada',
      'checkin',
      'en_uso',
      'finalizada',
      'checkout_automatico'
    )
    and not (r.archivo_ruta is not null and r.estado = 'pendiente_aprobacion')
    and (
      lower(s.nombre) like '%laboratorio de impresión%'
      or lower(s.nombre) like '%prototipado%'
    )
    and date_trunc('week', r.inicio at time zone 'America/Santiago') =
      date_trunc('week', inicio_local);

  if minutos_usados + minutos_nuevos > limite * 60 then
    raise exception 'LIMITE_SEMANAL: te quedan % horas esta semana y esta reserva requiere % horas',
      round(greatest(0, limite - minutos_usados / 60), 2),
      round(minutos_nuevos / 60, 2);
  end if;

  select coalesce(
    sum(
      coalesce(
        r.minutos_aprobados,
        extract(epoch from (r.fin - r.inicio)) / 60
      )
    ),
    0
  )
    into minutos_mensuales
  from public.reservations r
  join public.profiles rp on rp.id = r.user_id
  join public.spaces s on s.id = r.space_id
  where upper(regexp_replace(rp.rut, '[^0-9kK]', '', 'g')) = rut_key
    and r.id is distinct from new.id
    and r.estado in (
      'pendiente',
      'pendiente_aprobacion',
      'confirmada',
      'checkin',
      'en_uso',
      'finalizada',
      'checkout_automatico'
    )
    and not (r.archivo_ruta is not null and r.estado = 'pendiente_aprobacion')
    and (
      lower(s.nombre) like '%laboratorio de impresión%'
      or lower(s.nombre) like '%prototipado%'
    )
    and date_trunc('month', r.inicio at time zone 'America/Santiago') =
      date_trunc('month', inicio_local);

  if minutos_mensuales + minutos_nuevos > limite_mensual * 60 then
    raise exception 'LIMITE_MENSUAL: te quedan % horas este mes y esta reserva requiere % horas',
      round(greatest(0, limite_mensual - minutos_mensuales / 60), 2),
      round(minutos_nuevos / 60, 2);
  end if;

  return new;
end $$;

alter table public.eventos add column if not exists estado text not null default 'aprobado';
alter table public.eventos add column if not exists solicitado_por uuid references public.profiles(id);
alter table public.eventos add column if not exists asistentes text;
alter table public.eventos add column if not exists revisado_por uuid references public.profiles(id);
alter table public.eventos add column if not exists revisado_at timestamptz;

alter table public.eventos drop constraint if exists eventos_estado_check;
alter table public.eventos add constraint eventos_estado_check
  check (estado in ('pendiente', 'aprobado', 'rechazado'));

drop policy if exists "eventos: solicitar" on public.eventos;
create policy "eventos: solicitar" on public.eventos for insert to authenticated
with check (
  solicitado_por = auth.uid()
  and estado = 'pendiente'
  and activo = false
);

create or replace function public.revisar_solicitud_evento(
  p_evento_id bigint,
  p_aprobar boolean
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  e public.eventos%rowtype;
begin
  if not public.es_admin(auth.uid()) then
    raise exception 'Solo administración puede revisar solicitudes';
  end if;

  select * into e
  from public.eventos
  where id = p_evento_id
  for update;

  if not found or e.estado <> 'pendiente' then
    raise exception 'Solicitud no disponible';
  end if;

  if p_aprobar and e.space_id is not null then
    if exists (
      select 1
      from public.reservations r
      where r.space_id = e.space_id
        and r.estado in ('pendiente_aprobacion', 'confirmada', 'checkin', 'en_uso')
        and r.inicio < e.fin
        and r.fin > e.inicio
    ) or exists (
      select 1
      from public.eventos x
      where x.id <> e.id
        and x.activo
        and x.estado = 'aprobado'
        and x.space_id = e.space_id
        and x.inicio < e.fin
        and x.fin > e.inicio
    ) then
      raise exception 'El espacio ya está ocupado en ese horario';
    end if;
  end if;

  update public.eventos
  set estado = case when p_aprobar then 'aprobado' else 'rechazado' end,
      activo = p_aprobar,
      revisado_por = auth.uid(),
      revisado_at = now()
  where id = p_evento_id;
end $$;

revoke all on function public.revisar_solicitud_evento(bigint, boolean) from public, anon;
grant execute on function public.revisar_solicitud_evento(bigint, boolean) to authenticated;

commit;
