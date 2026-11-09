-- ============================================================================
-- Hub Providencia · esquema para Supabase
-- Cómo usarlo:
--   1. Supabase → SQL Editor → New query
--   2. Pega este archivo completo y presiona Run (⌘/Ctrl + Enter)
--   3. En index.html, arriba del <script>, pega la URL del proyecto en
--      SUPABASE_URL y la clave ANON/PUBLISHABLE en SUPABASE_KEY.
-- ============================================================================

-- Tabla de reservas (id = id local de la app, por eso es clave primaria simple)
create table if not exists reservas (
  id         bigint primary key,
  quien      text not null,          -- nombre completo de la persona
  rut        text,                   -- 12.345.678-5
  profesion  text,
  correo     text,
  esp        int  not null,          -- id del espacio (1..7)
  ini        timestamptz not null,   -- inicio del bloque (hora local)
  n          int  not null default 1,-- cantidad de bloques de 1 hora
  estado     text not null,          -- confirmada | en_uso | finalizada | expirada | cancelada
  plazo      timestamptz,            -- vencimiento del check-in
  ci         timestamptz,            -- check-in
  co         timestamptz,            -- check-out
  otro       boolean not null default false, -- true = reserva de ejemplo de otra persona
  act        bigint not null default 0       -- timestamp del último cambio (para sincronizar)
);

-- Bitácora: una fila por cada cambio de estado
create table if not exists bitacora (
  id     bigint generated always as identity primary key,
  ts     timestamptz not null,
  ev     text,      -- confirmada | check-in | check-out | cancelada | expirada
  res    bigint,    -- id de la reserva
  actor  text,      -- nombre de quien actuó, 'Recepción' o 'Sistema'
  txt    text       -- detalle legible
);

create index if not exists reservas_ini_idx on reservas (ini);
create index if not exists bitacora_ts_idx  on bitacora (ts desc);

-- Seguridad a nivel de fila: la app usa la clave anónima, así que dejamos
-- lectura/escritura abierta para la demo. Si más adelante agregas autenticación,
-- reemplaza estas políticas por políticas por usuario.
alter table reservas enable row level security;
alter table bitacora enable row level security;

drop policy if exists "acceso reservas" on reservas;
drop policy if exists "acceso bitacora" on bitacora;
create policy "acceso reservas" on reservas for all using (true) with check (true);
create policy "acceso bitacora" on bitacora for all using (true) with check (true);

-- Verificación rápida
select 'reservas' as tabla, count(*) as filas from reservas
union all
select 'bitacora', count(*) from bitacora;
