-- Ejecutar después de 0008. Archivos privados y revisión de reservas.
begin;

alter table public.spaces add column if not exists requiere_archivo boolean not null default false;
update public.spaces set requiere_archivo = true
where nombre ~* '(impr(esión|esion|esora).*3d|3d.*impr|espacio de prototipado)';

alter table public.reservations
  add column if not exists archivo_ruta text unique,
  add column if not exists archivo_nombre text,
  add column if not exists minutos_aprobados integer check (minutos_aprobados between 1 and 10080);

insert into storage.buckets (id, name, public, file_size_limit)
values ('archivos-reservas', 'archivos-reservas', false, 4194304)
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit;

drop policy if exists "archivos reservas: subir propio" on storage.objects;
create policy "archivos reservas: subir propio" on storage.objects for insert to authenticated
with check (bucket_id = 'archivos-reservas' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "archivos reservas: leer autorizado" on storage.objects;
create policy "archivos reservas: leer autorizado" on storage.objects for select to authenticated
using (bucket_id = 'archivos-reservas'
  and ((storage.foldername(name))[1] = auth.uid()::text or public.es_admin(auth.uid())));

drop policy if exists "archivos reservas: limpiar carga sin reserva" on storage.objects;
create policy "archivos reservas: limpiar carga sin reserva" on storage.objects for delete to authenticated
using (bucket_id = 'archivos-reservas' and (storage.foldername(name))[1] = auth.uid()::text
  and not exists (select 1 from public.reservations r where r.archivo_ruta = name));

create or replace function public.proteger_archivo_reserva()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  requiere boolean;
  es_admin boolean := coalesce(public.es_admin(auth.uid()), false);
begin
  if tg_op = 'INSERT' then
    select requiere_archivo into requiere from public.spaces where id = new.space_id;
    if requiere or new.archivo_ruta is not null or new.archivo_nombre is not null then
      if not requiere or new.estado <> 'pendiente_aprobacion' or new.archivo_ruta is null
         or nullif(btrim(new.archivo_nombre), '') is null or length(new.archivo_nombre) > 255
         or split_part(new.archivo_ruta, '/', 1) <> new.user_id::text
         or not exists (select 1 from storage.objects o
             where o.bucket_id = 'archivos-reservas' and o.name = new.archivo_ruta) then
        raise exception 'ARCHIVO_REQUERIDO: la solicitud debe incluir un archivo válido';
      end if;
    end if;
    if new.minutos_aprobados is not null then
      raise exception 'La duración solo puede registrarse al aprobar';
    end if;
  else
    if (new.archivo_ruta, new.archivo_nombre) is distinct from (old.archivo_ruta, old.archivo_nombre) then
      raise exception 'No se puede cambiar el archivo de la solicitud';
    end if;
    if auth.uid() is not null and not es_admin then
      if (new.space_id, new.inicio, new.fin, new.minutos_aprobados)
           is distinct from (old.space_id, old.inicio, old.fin, old.minutos_aprobados)
         or (old.estado = 'pendiente_aprobacion' and new.estado not in ('pendiente_aprobacion','cancelada')) then
        raise exception 'Solo administración puede cambiar o resolver la solicitud';
      end if;
    end if;
    if new.minutos_aprobados is distinct from old.minutos_aprobados
       and not (new.archivo_ruta is not null and old.estado = 'pendiente_aprobacion'
         and new.estado = 'confirmada') then
      raise exception 'La duración solo puede registrarse al aprobar';
    end if;
    if new.archivo_ruta is not null and new.estado in ('confirmada','checkin','en_uso','finalizada','checkout_automatico')
       and new.minutos_aprobados is null then
      raise exception 'Ingresa el tiempo estimado antes de aprobar la reserva';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists reservas_proteger_archivo on public.reservations;
create trigger reservas_proteger_archivo before insert or update on public.reservations
for each row execute function public.proteger_archivo_reserva();

create or replace function public.validar_limite_horas_reserva()
returns trigger language plpgsql security definer set search_path=public as $$
declare
  p public.profiles%rowtype;
  limite numeric;
  minutos_usados numeric;
  minutos_nuevos numeric;
  inicio_local timestamp;
  rut_key text;
begin
  if new.estado not in ('pendiente','pendiente_aprobacion','confirmada','checkin','en_uso') then return new; end if;
  select * into p from public.profiles where id=new.user_id;
  if not found then raise exception 'No existe el perfil de la cuenta'; end if;
  rut_key := upper(regexp_replace(p.rut, '[^0-9kK]', '', 'g'));
  perform pg_advisory_xact_lock(hashtextextended(rut_key,0));

  if exists (select 1 from public.spaces s where s.id=new.space_id and s.solo_residentes)
     and not (p.residente and p.residente_space_id=new.space_id
       and (now() at time zone 'America/Santiago')::date between p.residente_desde and p.residente_hasta
       and (new.inicio at time zone 'America/Santiago')::date between p.residente_desde and p.residente_hasta) then
    raise exception 'Este espacio es exclusivo de residentes habilitados por administración';
  end if;
  if exists (select 1 from public.eventos e where e.space_id=new.space_id and e.activo and e.estado='aprobado'
      and e.inicio<new.fin and e.fin>new.inicio) then
    raise exception 'El espacio está reservado para un evento en ese horario';
  end if;

  -- Las solicitudes con archivo no consumen saldo hasta confirmarse.
  if new.archivo_ruta is not null and new.estado = 'pendiente_aprobacion' then
    return new;
  end if;
  -- Pasar a check-in no representa un cargo nuevo.
  if tg_op = 'UPDATE' then
    if old.estado in ('confirmada','checkin','en_uso')
       and (old.user_id, old.inicio, old.fin, old.minutos_aprobados)
           is not distinct from (new.user_id, new.inicio, new.fin, new.minutos_aprobados) then
      return new;
    end if;
  end if;

  select coalesce(p.limite_horas_semanal, nullif(s.valor,'')::numeric, 15)
    into limite from public.settings s where s.clave='limite_horas_semanal_global';
  if limite is null then limite := coalesce(p.limite_horas_semanal,15); end if;
  minutos_nuevos := coalesce(new.minutos_aprobados, extract(epoch from (new.fin-new.inicio))/60);
  inicio_local := new.inicio at time zone 'America/Santiago';
  select coalesce(sum(coalesce(r.minutos_aprobados, extract(epoch from (r.fin-r.inicio))/60)),0) into minutos_usados
  from public.reservations r join public.profiles rp on rp.id=r.user_id
  where upper(regexp_replace(rp.rut, '[^0-9kK]', '', 'g'))=rut_key
    and r.id is distinct from new.id
    and r.estado in ('pendiente','pendiente_aprobacion','confirmada','checkin','en_uso','finalizada','checkout_automatico')
    and not (r.archivo_ruta is not null and r.estado = 'pendiente_aprobacion')
    and date_trunc('week',r.inicio at time zone 'America/Santiago')=date_trunc('week',inicio_local);
  if minutos_usados + minutos_nuevos > limite * 60 then
    raise exception 'LIMITE_SEMANAL: te quedan % horas esta semana y esta reserva requiere % horas',
      round(greatest(0, limite - minutos_usados / 60), 2), round(minutos_nuevos / 60, 2);
  end if;
  return new;
end $$;

create or replace function public.resolver_reserva(p_id bigint, p_aprobar boolean, p_minutos integer, p_motivo text)
returns void language plpgsql security definer set search_path = public as $$
declare
  reserva public.reservations%rowtype;
  administrador text;
  resultado text;
begin
  select nombre_completo into administrador from public.profiles
  where id = auth.uid() and role = 'admin' and activo;
  if not found then raise exception 'Acción reservada para administración'; end if;

  select * into reserva from public.reservations where id = p_id for update;
  if not found or reserva.estado <> 'pendiente_aprobacion' then
    raise exception 'La solicitud ya fue resuelta o no existe';
  end if;
  if p_aprobar and reserva.inicio <= now() then
    raise exception 'El horario reservado ya comenzó';
  end if;
  if p_aprobar and reserva.archivo_ruta is not null then
    if p_minutos is null or p_minutos not between 1 and 10080 then
      raise exception 'Ingresa una duración estimada válida';
    end if;
    if not exists (select 1 from storage.objects o where o.bucket_id = 'archivos-reservas' and o.name = reserva.archivo_ruta) then
      raise exception 'El archivo de la solicitud no está disponible';
    end if;
  else
    p_minutos := null;
  end if;

  resultado := case when p_aprobar then 'confirmada' else 'rechazada' end;
  update public.reservations set estado = resultado, minutos_aprobados = p_minutos,
    updated_at = now() where id = p_id;
  insert into public.reservation_events (reservation_id, evento, actor, detalle)
  values (p_id, resultado, administrador, case
    when p_minutos is not null then format('Tiempo estimado aprobado: %s min', p_minutos)
    else nullif(left(btrim(p_motivo), 500), '')
  end);
end $$;
revoke all on function public.resolver_reserva(bigint, boolean, integer, text) from public, anon;
grant execute on function public.resolver_reserva(bigint, boolean, integer, text) to authenticated;

commit;
