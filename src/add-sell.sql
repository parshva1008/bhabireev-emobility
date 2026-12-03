-- Run once in Supabase SQL Editor. Safe to run again.
create table if not exists public.sell_requests (
  id uuid primary key,
  request_type text not null check (request_type in ('sell','exchange')),
  customer_name text not null check (char_length(customer_name) between 1 and 100),
  phone text not null check (char_length(phone) between 10 and 16),
  vehicle_model text not null check (char_length(vehicle_model) between 1 and 100),
  year integer check (year between 2000 and 2100),
  km integer check (km between 0 and 2000000),
  expected_price numeric(12,2) check (expected_price between 0 and 10000000),
  wanted_vehicle text check (char_length(wanted_vehicle) <= 100),
  notes text check (char_length(notes) <= 1000),
  status text not null default 'new' check (status in ('new','contacted','inspected','bought','closed')),
  created_at timestamptz not null default now()
);
alter table public.sell_requests enable row level security;

-- Visitors can only send a request. Only the owner can read, change or delete.
revoke all on public.sell_requests from anon, authenticated;
grant insert on public.sell_requests to anon, authenticated;
grant select, update, delete on public.sell_requests to authenticated;

drop policy if exists "Anyone can send a sell request" on public.sell_requests;
create policy "Anyone can send a sell request" on public.sell_requests
for insert to anon, authenticated with check (status = 'new');
drop policy if exists "Admins manage sell requests" on public.sell_requests;
create policy "Admins manage sell requests" on public.sell_requests
for all to authenticated using (public.is_site_admin()) with check (public.is_site_admin());

-- Spam limit: 3 requests per phone number and 15 in total per hour.
create or replace function public.limit_sell_requests()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.sell_requests where phone = new.phone and created_at > now() - interval '1 hour') >= 3
     or (select count(*) from public.sell_requests where created_at > now() - interval '1 hour') >= 15 then
    raise exception 'Too many requests just now. Please WhatsApp us.';
  end if;
  new.created_at := now();
  return new;
end;
$$;
drop trigger if exists limit_sell_requests on public.sell_requests;
create trigger limit_sell_requests before insert on public.sell_requests
for each row execute function public.limit_sell_requests();

-- Photos: private storage. A visitor can add only the 8 named photos, only to a request made in the last 30 minutes.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('sell-photos','sell-photos',false,3145728,array['image/jpeg'])
on conflict (id) do update set public = false, file_size_limit = 3145728, allowed_mime_types = array['image/jpeg'];

create or replace function public.can_upload_sell_photo(path text)
returns boolean language sql stable security definer set search_path = '' as $$
  select path ~ '^[0-9a-f-]{36}/(front|back|left|right|front-tyre|rear-tyre|meter|battery-charger)\.jpg$'
    and exists (select 1 from public.sell_requests r
      where r.id::text = split_part(path, '/', 1) and r.created_at > now() - interval '30 minutes');
$$;
revoke all on function public.can_upload_sell_photo(text) from public;
grant execute on function public.can_upload_sell_photo(text) to anon, authenticated;

drop policy if exists "Visitors can add sell photos" on storage.objects;
create policy "Visitors can add sell photos" on storage.objects
for insert to anon, authenticated with check (bucket_id = 'sell-photos' and public.can_upload_sell_photo(name));
drop policy if exists "Admins can view sell photos" on storage.objects;
create policy "Admins can view sell photos" on storage.objects
for select to authenticated using (bucket_id = 'sell-photos' and public.is_site_admin());
drop policy if exists "Admins can delete sell photos" on storage.objects;
create policy "Admins can delete sell photos" on storage.objects
for delete to authenticated using (bucket_id = 'sell-photos' and public.is_site_admin());

notify pgrst, 'reload schema';
