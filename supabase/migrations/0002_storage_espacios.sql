-- ============================================================================
-- Storage: imágenes de espacios (bucket público "espacios")
-- Ejecutar después de 0001_init.sql
-- ============================================================================
insert into storage.buckets (id, name, public)
values ('espacios', 'espacios', true)
on conflict (id) do nothing;

drop policy if exists "espacios: leer imagenes" on storage.objects;
drop policy if exists "espacios: admin sube imagenes" on storage.objects;

create policy "espacios: leer imagenes" on storage.objects
  for select to public
  using (bucket_id = 'espacios');

create policy "espacios: admin sube imagenes" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'espacios' and public.es_admin(auth.uid()));
