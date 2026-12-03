-- Run this once in Supabase → SQL Editor

create table if not exists public.exchange_requests (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  customer_name text not null check (char_length(customer_name) between 1 and 100),
  phone text not null check (char_length(phone) between 10 and 16),
  email text check (email is null or char_length(email) <= 254),
  vehicle_model text not null check (vehicle_model in (
    'Ather 450X','Ather 450S','Ather Rizta S','Ather Rizta Z',
    'Ola S1 Pro Gen 2','Bajaj Chetak','TVS iQube'
  )),
  manufacture_year int,
  odometer_km int check (odometer_km is null or odometer_km >= 0),
  colour text check (colour is null or char_length(colour) <= 60),
  expected_price numeric check (expected_price is null or expected_price >= 0),
  wanted_vehicle text check (wanted_vehicle is null or char_length(wanted_vehicle) <= 120),
  notes text check (notes is null or char_length(notes) <= 2000),
  photo_paths jsonb not null default '{}'::jsonb,
  status text not null default 'new'
);

alter table public.exchange_requests enable row level security;

-- Anyone can submit a request (status must start as 'new')
drop policy if exists "public can submit exchange" on public.exchange_requests;
create policy "public can submit exchange" on public.exchange_requests
  for insert to anon, authenticated
  with check (status = 'new');

-- Only the signed-in owner can read / update / delete
-- (If your other tables use an owner-check function or email check, use the same condition here.)
drop policy if exists "owner reads exchange" on public.exchange_requests;
create policy "owner reads exchange" on public.exchange_requests
  for select to authenticated using (true);

drop policy if exists "owner updates exchange" on public.exchange_requests;
create policy "owner updates exchange" on public.exchange_requests
  for update to authenticated using (true) with check (true);

drop policy if exists "owner deletes exchange" on public.exchange_requests;
create policy "owner deletes exchange" on public.exchange_requests
  for delete to authenticated using (true);

-- Private storage bucket for customer photos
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
  using (bucket_id = 'exchange-photos');

drop policy if exists "owner deletes exchange photos" on storage.objects;
create policy "owner deletes exchange photos" on storage.objects
  for delete to authenticated
  using (bucket_id = 'exchange-photos');
