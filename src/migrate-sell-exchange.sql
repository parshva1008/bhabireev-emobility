-- Bhabireev E-Mobility: Sell & Exchange requests
-- Run in Supabase SQL Editor. Safe for an existing exchange_requests table.

create table if not exists public.exchange_requests (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  request_type text not null default 'exchange' check (request_type in ('sell','exchange')),
  vehicle_brand text not null check (vehicle_brand in ('Ather','Ola','Chetak','TVS','Bajaj','Hero')),
  customer_name text not null check (char_length(customer_name) between 1 and 100),
  phone text not null check (char_length(phone) between 10 and 16),
  email text check (email is null or char_length(email) <= 254),
  vehicle_model text not null check (char_length(vehicle_model) between 1 and 100),
  manufacture_year int,
  odometer_km int check (odometer_km is null or odometer_km >= 0),
  colour text check (colour is null or char_length(colour) <= 60),
  expected_price numeric check (expected_price is null or expected_price >= 0),
  wanted_vehicle text check (wanted_vehicle is null or char_length(wanted_vehicle) <= 120),
  notes text check (notes is null or char_length(notes) <= 2000),
  photo_paths jsonb not null default '{}'::jsonb,
  status text not null default 'new'
);

alter table public.exchange_requests
  add column if not exists request_type text not null default 'exchange',
  add column if not exists vehicle_brand text;

alter table public.exchange_requests
  drop constraint if exists exchange_requests_vehicle_model_check;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'exchange_requests_request_type_check'
      and conrelid = 'public.exchange_requests'::regclass
  ) then
    alter table public.exchange_requests
      add constraint exchange_requests_request_type_check
      check (request_type in ('sell','exchange'));
  end if;
  if not exists (
    select 1 from pg_constraint
    where conname = 'exchange_requests_vehicle_brand_check'
      and conrelid = 'public.exchange_requests'::regclass
  ) then
    alter table public.exchange_requests
      add constraint exchange_requests_vehicle_brand_check
      check (vehicle_brand is null or vehicle_brand in ('Ather','Ola','Chetak','TVS','Bajaj','Hero'));
  end if;
end $$;

alter table public.exchange_requests enable row level security;

drop policy if exists "public can submit exchange" on public.exchange_requests;
create policy "public can submit exchange" on public.exchange_requests
  for insert to anon, authenticated
  with check (status = 'new' and request_type in ('sell','exchange')
    and vehicle_brand in ('Ather','Ola','Chetak','TVS','Bajaj','Hero'));

drop policy if exists "owner reads exchange" on public.exchange_requests;
create policy "owner reads exchange" on public.exchange_requests
  for select to authenticated using (public.is_site_admin());

drop policy if exists "owner updates exchange" on public.exchange_requests;
create policy "owner updates exchange" on public.exchange_requests
  for update to authenticated using (public.is_site_admin()) with check (public.is_site_admin());

drop policy if exists "owner deletes exchange" on public.exchange_requests;
create policy "owner deletes exchange" on public.exchange_requests
  for delete to authenticated using (public.is_site_admin());

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('exchange-photos', 'exchange-photos', false, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

drop policy if exists "public uploads exchange photos" on storage.objects;
create policy "public uploads exchange photos" on storage.objects
  for insert to anon, authenticated
  with check (bucket_id = 'exchange-photos');

drop policy if exists "owner views exchange photos" on storage.objects;
create policy "owner views exchange photos" on storage.objects
  for select to authenticated
  using (bucket_id = 'exchange-photos' and public.is_site_admin());

drop policy if exists "owner deletes exchange photos" on storage.objects;
create policy "owner deletes exchange photos" on storage.objects
  for delete to authenticated
  using (bucket_id = 'exchange-photos' and public.is_site_admin());

notify pgrst, 'reload schema';
