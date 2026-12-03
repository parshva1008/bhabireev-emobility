-- Run once in Supabase SQL Editor. Safe to run again.
alter table public.enquiries add column if not exists follow_up_date date;
alter table public.site_settings add column if not exists referral_text text;

create table if not exists public.sales_records (
  id uuid primary key default gen_random_uuid(),
  vehicle_id uuid references public.vehicles(id) on delete set null,
  vehicle_label text not null,
  registration_no text,
  purchase_price numeric(12,2) not null default 0,
  repair_cost numeric(12,2) not null default 0,
  selling_price numeric(12,2) not null default 0,
  sale_date date,
  customer_name text,
  customer_phone text,
  customer_address text,
  warranty_years integer not null default 0 check (warranty_years between 0 and 5),
  guarantee_text text,
  notes text,
  created_at timestamptz not null default now()
);
-- Owner only: website visitors get no access at all.
alter table public.sales_records enable row level security;
drop policy if exists "Admins manage sales records" on public.sales_records;
create policy "Admins manage sales records" on public.sales_records
for all to authenticated using (public.is_site_admin()) with check (public.is_site_admin());
