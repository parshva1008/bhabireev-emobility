-- Run once in Supabase SQL Editor BEFORE putting the new website live. Safe to run again.
alter table public.site_settings
  add column if not exists background_colour text,
  add column if not exists surface_colour text,
  add column if not exists dark_colour text,
  add column if not exists text_colour text,
  add column if not exists contact_eyebrow text,
  add column if not exists contact_title text,
  add column if not exists contact_description text,
  add column if not exists contact_cta_text text,
  add column if not exists contact_phone_label text,
  add column if not exists contact_whatsapp_label text,
  add column if not exists contact_email_label text,
  add column if not exists enquiry_eyebrow text,
  add column if not exists enquiry_title text,
  add column if not exists enquiry_name_label text,
  add column if not exists enquiry_phone_label text,
  add column if not exists enquiry_email_label text,
  add column if not exists enquiry_colour_label text,
  add column if not exists enquiry_message_label text,
  add column if not exists enquiry_message_placeholder text,
  add column if not exists enquiry_submit_text text,
  add column if not exists enquiry_success_message text,
  add column if not exists vehicles_sold integer default 22,
  add column if not exists call_hours text,
  add column if not exists guarantee_text text,
  add column if not exists reviews text,
  add column if not exists privacy_notice text,
  add column if not exists show_emi boolean default false;

alter table public.vehicles
  add column if not exists warranty_type text not null default 'none' check (warranty_type in ('none','seller','company')),
  add column if not exists warranty_details text,
  add column if not exists inspection jsonb not null default '{}';

-- Spam limit: 3 enquiries per phone number and 40 in total per hour.
create or replace function public.limit_enquiries()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.enquiries where phone = new.phone and created_at > now() - interval '1 hour') >= 3
     or (select count(*) from public.enquiries where created_at > now() - interval '1 hour') >= 40 then
    raise exception 'Too many enquiries just now. Please call or WhatsApp us.';
  end if;
  new.created_at := now();
  return new;
end;
$$;
drop trigger if exists limit_enquiries on public.enquiries;
create trigger limit_enquiries before insert on public.enquiries
for each row execute function public.limit_enquiries();
