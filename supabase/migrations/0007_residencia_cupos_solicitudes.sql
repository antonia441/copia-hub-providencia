-- Permisos temporales de residente, límites de uso y solicitudes de eventos.
-- Ejecutar después de 0006.

alter table public.profiles
  add column if not exists residente boolean not null default false,
  add column if not exists residente_space_id bigint references public.spaces(id),
  add column if not exists residente_desde date,
  add column if not exists residente_hasta date,
  add column if not exists limite_horas_semanal numeric(6,2),
  add column if not exists limite_horas_mensual numeric(6,2);

alter table public.profiles drop constraint if exists profiles_residente_asignacion;
alter table public.profiles add constraint profiles_residente_asignacion check (
  (not residente) or (residente_space_id is not null and residente_desde is not null
    and residente_hasta is not null and residente_hasta >= residente_desde)
);
alter table public.profiles drop constraint if exists profiles_limites_horas;
alter table public.profiles add constraint profiles_limites_horas check (
  (limite_horas_semanal is null or limite_horas_semanal >= 0)
  and (limite_horas_mensual is null or limite_horas_mensual >= 0)
);

-- Solo administración puede conceder/quitar residencia y establecer topes.
create or replace function public.proteger_residencia_y_limites()
returns trigger language plpgsql security invoker set search_path = public as $$
begin
  if (new.residente, new.residente_space_id, new.residente_desde, new.residente_hasta,
      new.limite_horas_semanal, new.limite_horas_mensual)
     is distinct from
     (old.residente, old.residente_space_id, old.residente_desde, old.residente_hasta,
      old.limite_horas_semanal, old.limite_horas_mensual)
     and auth.uid() is not null and not public.es_admin(auth.uid()) then
    raise exception 'Solo administración puede asignar residencia o límites de uso';
  end if;
  return new;
end $$;
drop trigger if exists proteger_residencia_y_limites_trigger on public.profiles;
create trigger proteger_residencia_y_limites_trigger before update on public.profiles
for each row execute function public.proteger_residencia_y_limites();

-- Límites individuales en horas, contando reservas activas de la semana/mes calendario.
create or replace function public.validar_limite_horas_reserva()
returns trigger language plpgsql security definer set search_path = public as $$
declare p public.profiles%rowtype; h numeric; semana numeric; mes numeric; inicio_local timestamp;
begin
  if new.estado not in ('pendiente_aprobacion','confirmada','checkin','en_uso') then return new; end if;
  if exists (select 1 from public.eventos e where e.space_id=new.space_id and e.activo and e.estado='aprobado'
      and e.inicio<new.fin and e.fin>new.inicio) then
    raise exception 'El espacio está reservado para un evento en ese horario';
  end if;
  select * into p from public.profiles where id = new.user_id;
  if p.limite_horas_semanal is null and p.limite_horas_mensual is null then return new; end if;
  h := extract(epoch from (new.fin-new.inicio))/3600.0;
  inicio_local := new.inicio at time zone 'America/Santiago';
  select coalesce(sum(extract(epoch from (r.fin-r.inicio))/3600.0),0) into semana
    from public.reservations r where r.user_id=new.user_id and r.id is distinct from new.id
      and r.estado in ('pendiente_aprobacion','confirmada','checkin','en_uso')
      and date_trunc('week', r.inicio at time zone 'America/Santiago') = date_trunc('week', inicio_local);
  select coalesce(sum(extract(epoch from (r.fin-r.inicio))/3600.0),0) into mes
    from public.reservations r where r.user_id=new.user_id and r.id is distinct from new.id
      and r.estado in ('pendiente_aprobacion','confirmada','checkin','en_uso')
      and date_trunc('month', r.inicio at time zone 'America/Santiago') = date_trunc('month', inicio_local);
  if p.limite_horas_semanal is not null and semana+h > p.limite_horas_semanal then
    raise exception 'LIMITE_SEMANAL: superas el límite semanal de horas';
  end if;
  if p.limite_horas_mensual is not null and mes+h > p.limite_horas_mensual then
    raise exception 'LIMITE_MENSUAL: superas el límite mensual de horas';
  end if;
  return new;
end $$;
drop trigger if exists reservas_validar_limite_horas on public.reservations;
create trigger reservas_validar_limite_horas before insert or update of inicio,fin,estado,user_id
on public.reservations for each row execute function public.validar_limite_horas_reserva();

alter table public.eventos add column if not exists estado text not null default 'aprobado';
alter table public.eventos add column if not exists solicitado_por uuid references public.profiles(id);
alter table public.eventos add column if not exists asistentes text;
alter table public.eventos add column if not exists revisado_por uuid references public.profiles(id);
alter table public.eventos add column if not exists revisado_at timestamptz;
alter table public.eventos drop constraint if exists eventos_estado_check;
alter table public.eventos add constraint eventos_estado_check check (estado in ('pendiente','aprobado','rechazado'));

create or replace function public.validar_evento_bloqueo()
returns trigger language plpgsql security definer set search_path=public as $$
begin
  if new.activo and new.estado='aprobado' and new.space_id is not null then
    if exists (select 1 from public.reservations r where r.space_id=new.space_id
      and r.estado in ('pendiente','pendiente_aprobacion','confirmada','checkin','en_uso')
      and r.inicio<new.fin and r.fin>new.inicio)
      or exists (select 1 from public.eventos e where e.id<>new.id and e.activo and e.estado='aprobado'
      and e.space_id=new.space_id and e.inicio<new.fin and e.fin>new.inicio) then
      raise exception 'El espacio ya está ocupado en ese horario';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists eventos_validar_bloqueo on public.eventos;
create trigger eventos_validar_bloqueo before insert or update of space_id,inicio,fin,estado,activo
on public.eventos for each row execute function public.validar_evento_bloqueo();

-- Asistencia del día del evento, registrada por administración.
alter table public.inscripciones add column if not exists asistio_at timestamptz;
drop policy if exists "inscripciones: admin asistencia" on public.inscripciones;
create policy "inscripciones: admin asistencia" on public.inscripciones for update to authenticated
using (public.es_admin(auth.uid())) with check (public.es_admin(auth.uid()));

-- La disponibilidad incluye eventos publicados y aprobados.
create or replace function public.disponibilidad(desde timestamptz, hasta timestamptz)
returns table (space_id bigint, inicio timestamptz, fin timestamptz, estado text)
language plpgsql stable security definer set search_path=public as $$
begin
  return query
    select r.space_id,r.inicio,r.fin,r.estado from public.reservations r
    where r.estado in ('pendiente_aprobacion','confirmada','checkin','en_uso')
      and r.inicio<hasta and r.fin>desde
    union all
    select e.space_id,e.inicio,e.fin,'evento'::text from public.eventos e
    where e.activo and e.estado='aprobado' and e.space_id is not null
      and e.inicio<hasta and e.fin>desde;
end $$;
create or replace function public.ocupacion_espacios(desde timestamptz, hasta timestamptz)
returns table (space_id bigint, inicio timestamptz, fin timestamptz, estado text, es_mia boolean)
language plpgsql stable security definer set search_path=public as $$
begin
  return query
    select r.space_id,r.inicio,r.fin,r.estado,(r.user_id=auth.uid()) from public.reservations r
      where r.estado in ('pendiente','pendiente_aprobacion','confirmada','checkin','en_uso')
        and r.inicio<hasta and r.fin>desde
    union all
    select e.space_id,e.inicio,e.fin,'evento'::text,false from public.eventos e
      where e.activo and e.estado='aprobado' and e.space_id is not null
        and e.inicio<hasta and e.fin>desde;
end $$;

-- Las solicitudes no aparecen al público ni bloquean espacio hasta ser aprobadas.
drop policy if exists "eventos: leer activos" on public.eventos;
create policy "eventos: leer aprobados" on public.eventos for select to authenticated
using ((activo and estado='aprobado') or public.es_admin(auth.uid()) or solicitado_por=auth.uid());
drop policy if exists "eventos: solicitar" on public.eventos;
create policy "eventos: solicitar" on public.eventos for insert to authenticated
with check (solicitado_por=auth.uid() and estado='pendiente' and activo=false);

create or replace function public.revisar_solicitud_evento(p_evento_id bigint, p_aprobar boolean)
returns void language plpgsql security definer set search_path=public as $$
declare e public.eventos%rowtype;
begin
  if not public.es_admin(auth.uid()) then raise exception 'Solo administración puede revisar solicitudes'; end if;
  select * into e from public.eventos where id=p_evento_id for update;
  if not found or e.estado <> 'pendiente' then raise exception 'Solicitud no disponible'; end if;
  if p_aprobar and e.space_id is not null then
    if exists (select 1 from public.reservations r where r.space_id=e.space_id
      and r.estado in ('pendiente_aprobacion','confirmada','checkin','en_uso')
      and r.inicio<e.fin and r.fin>e.inicio)
      or exists (select 1 from public.eventos x where x.id<>e.id and x.activo and x.estado='aprobado'
      and x.space_id=e.space_id and x.inicio<e.fin and x.fin>e.inicio) then
      raise exception 'El espacio ya está ocupado en ese horario';
    end if;
  end if;
  update public.eventos set estado=case when p_aprobar then 'aprobado' else 'rechazado' end,
    activo=p_aprobar,revisado_por=auth.uid(),revisado_at=now() where id=p_evento_id;
end $$;
revoke all on function public.revisar_solicitud_evento(bigint,boolean) from public, anon;
grant execute on function public.revisar_solicitud_evento(bigint,boolean) to authenticated;

