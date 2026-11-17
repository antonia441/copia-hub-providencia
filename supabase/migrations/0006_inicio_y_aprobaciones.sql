-- ============================================================================
-- Etapa (c): disponibilidad pública para el inicio y datos de espacios públicos
-- Ejecutar después de 0005
-- ============================================================================

-- Espacios activos con su descripción y reglas, sin exponer datos internos
create or replace function public.espacios_publicos()
returns table (
  id bigint, nombre text, tipo text, piso text, capacidad integer,
  descripcion text, reglas text, imagen_url text, max_horas_reserva integer,
  requiere_aprobacion boolean
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  return query
  select s.id, s.nombre, s.tipo, s.piso, s.capacidad, s.descripcion, s.reglas,
         s.imagen_url, s.max_horas_reserva, s.requiere_aprobacion
  from public.spaces s
  where s.activo
  order by s.piso nulls last, s.id;
end;
$$;

revoke execute on function public.espacios_publicos() from anon;
grant execute on function public.espacios_publicos() to anon;
grant execute on function public.espacios_publicos() to authenticated;

-- Disponibilidad por espacio: solo espacio y horario, nunca datos personales
create or replace function public.disponibilidad(
  desde timestamptz,
  hasta timestamptz
)
returns table (space_id bigint, inicio timestamptz, fin timestamptz, estado text)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  return query
  select r.space_id, r.inicio, r.fin, r.estado
  from public.reservations r
  where r.estado in ('pendiente_aprobacion', 'confirmada', 'checkin', 'en_uso')
    and r.inicio < hasta
    and r.fin > desde
  order by r.inicio;
end;
$$;

revoke execute on function public.disponibilidad(timestamptz, timestamptz) from anon;
grant execute on function public.disponibilidad(timestamptz, timestamptz) to anon;
grant execute on function public.disponibilidad(timestamptz, timestamptz) to authenticated;

-- Descripciones iniciales y reglas base (si el admin no las ha editado)
update public.spaces set descripcion =
  case nombre
    when 'Cowork' then 'Puestos de trabajo compartidos con enchufes y wifi.'
    when 'Sala de reuniones 1' then 'Sala equipada para reuniones pequeñas.'
    when 'Sala de reuniones 2' then 'Sala equipada para reuniones pequeñas.'
    when 'Espacio para charlas y actividades' then 'Salón multipropósito para charlas y actividades.'
    when 'Espacio de prototipado' then 'Mesa amplia para prototipar con materiales.'
    when 'GovTech Lab' then 'Laboratorio de gobierno digital y datos.'
    else 'Sala para actividades creativas.'
  end
where descripcion is null;

update public.spaces set reglas =
  'Respeta el horario de cierre, cuida el mobiliario y deja el espacio ordenado.'
where reglas is null;

-- La grilla de reserva también debe considerar reservas pendientes de aprobación
create or replace function public.ocupacion_espacios(
  desde timestamptz,
  hasta timestamptz
)
returns table (space_id bigint, inicio timestamptz, fin timestamptz, estado text, es_mia boolean)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  return query
  select r.space_id, r.inicio, r.fin, r.estado, (r.user_id = auth.uid()) as es_mia
  from public.reservations r
  where r.estado in ('pendiente', 'pendiente_aprobacion', 'confirmada', 'checkin', 'en_uso')
    and r.inicio < hasta
    and r.fin > desde
  order by r.inicio;
end;
$$;

revoke execute on function public.ocupacion_espacios(timestamptz, timestamptz) from anon;
grant execute on function public.ocupacion_espacios(timestamptz, timestamptz) to authenticated;
