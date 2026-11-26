-- Residencia asignada por administración y cupo semanal por RUT.
-- Ejecutar después de 0007.

begin;

alter table public.spaces add column if not exists solo_residentes boolean not null default false;

-- 0001 insertó los espacios iniciales con IDs explícitos. Si la secuencia
-- quedó atrás, se reanuda después del mayor ID sin modificar los espacios.
do $$
declare
  secuencia regclass := pg_get_serial_sequence('public.spaces', 'id')::regclass;
  mayor_id bigint := (select max(id) from public.spaces);
begin
  if mayor_id >= 1 and mayor_id >= coalesce(pg_sequence_last_value(secuencia), 0) then
    execute format('alter table public.spaces alter column id restart with %s', mayor_id + 1);
  end if;
end $$;

insert into public.spaces (nombre,tipo,piso,capacidad,activo,max_bloques,max_horas_reserva,requiere_aprobacion,solo_residentes,descripcion,reglas)
select 'Residencia Hub','cowork','Hub Providencia',1,true,15,15,false,true,
       'Espacio de uso exclusivo para cuentas habilitadas por administración mediante concurso.',
       'La habilitación debe estar vigente y ser asignada por la administración del Hub.'
where not exists (select 1 from public.spaces where lower(nombre)='residencia hub');

-- Evita multicuentas aunque el mismo RUT se registre con puntos, espacios o mayúsculas distintas.
do $$
begin
  if exists (
    select 1 from public.profiles
    group by upper(regexp_replace(rut, '[^0-9kK]', '', 'g'))
    having count(*) > 1
  ) then
    raise exception 'Hay cuentas con RUT duplicado al normalizar formato. Corrige esos perfiles antes de ejecutar esta migración.';
  end if;
end $$;
create unique index if not exists profiles_rut_normalizado_uidx
  on public.profiles (upper(regexp_replace(rut, '[^0-9kK]', '', 'g')));

insert into public.settings (clave,valor) values ('limite_horas_semanal_global','15')
on conflict (clave) do nothing;

-- El espacio de residencia solo aparece y se reserva para la cuenta ganadora,
-- en las fechas autorizadas por administración.
drop policy if exists "espacios: leer activos" on public.spaces;
create policy "espacios: leer activos" on public.spaces for select to authenticated
using (
  (activo and not solo_residentes)
  or (activo and solo_residentes and exists (
    select 1 from public.profiles p where p.id=auth.uid() and p.residente
      and p.residente_space_id=spaces.id and (now() at time zone 'America/Santiago')::date between p.residente_desde and p.residente_hasta
  ))
  or public.es_admin(auth.uid())
);

create or replace function public.espacios_publicos()
returns table (
  id bigint, nombre text, tipo text, piso text, capacidad integer,
  descripcion text, reglas text, imagen_url text, max_horas_reserva integer,
  requiere_aprobacion boolean
)
language plpgsql stable security definer set search_path=public as $$
begin
  return query
  select s.id,s.nombre,s.tipo,s.piso,s.capacidad,s.descripcion,s.reglas,s.imagen_url,
         s.max_horas_reserva,s.requiere_aprobacion
  from public.spaces s
  where s.activo and (not s.solo_residentes or exists (
    select 1 from public.profiles p where p.id=auth.uid() and p.residente
      and p.residente_space_id=s.id and (now() at time zone 'America/Santiago')::date between p.residente_desde and p.residente_hasta
  ))
  order by s.piso nulls last,s.id;
end $$;
grant execute on function public.espacios_publicos() to anon, authenticated;

-- Reemplaza el tope semanal anterior: un valor por perfil sobreescribe el
-- valor global; la reserva descuenta del saldo en cuanto queda activa.
create or replace function public.validar_limite_horas_reserva()
returns trigger language plpgsql security definer set search_path=public as $$
declare
  p public.profiles%rowtype;
  limite numeric;
  usadas numeric;
  horas_nuevas numeric;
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

  select coalesce(p.limite_horas_semanal, nullif(s.valor,'')::numeric, 15)
    into limite from public.settings s where s.clave='limite_horas_semanal_global';
  if limite is null then limite := coalesce(p.limite_horas_semanal,15); end if;
  horas_nuevas := extract(epoch from (new.fin-new.inicio))/3600.0;
  inicio_local := new.inicio at time zone 'America/Santiago';
  select coalesce(sum(extract(epoch from (r.fin-r.inicio))/3600.0),0) into usadas
  from public.reservations r join public.profiles rp on rp.id=r.user_id
  where upper(regexp_replace(rp.rut, '[^0-9kK]', '', 'g'))=rut_key
    and r.id is distinct from new.id
    and r.estado in ('pendiente','pendiente_aprobacion','confirmada','checkin','en_uso')
    and date_trunc('week',r.inicio at time zone 'America/Santiago')=date_trunc('week',inicio_local);
  if usadas+horas_nuevas > limite then
    raise exception 'LIMITE_SEMANAL: te quedan % horas esta semana y esta reserva requiere % horas',
      greatest(0,limite-usadas),horas_nuevas;
  end if;
  return new;
end $$;

-- Las solicitudes de eventos dejan de formar parte del flujo del producto.
update public.eventos set estado='rechazado',activo=false
where solicitado_por is not null and estado='pendiente';
drop policy if exists "eventos: solicitar" on public.eventos;
drop function if exists public.revisar_solicitud_evento(bigint,boolean);

commit;

