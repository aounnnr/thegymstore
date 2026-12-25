-- 0001_foundation.sql
-- Module 1 foundation: settings, audit log, rate limits, customer profiles and addresses.
-- Run once in the Supabase SQL editor. Row Level Security is enabled on every table.
-- Admin access never uses a database login: the Next.js server checks the admin
-- cookie and then uses the service-role key.

-- ---------------------------------------------------------------- helpers
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------- settings
create table public.settings (
  key        text primary key,
  value      jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.settings enable row level security;
create trigger settings_updated_at before update on public.settings
  for each row execute function public.set_updated_at();

insert into public.settings (key, value) values
  ('store_name',            '"TheGYMStore"'),
  ('currency',              '"PKR"'),
  ('shipping_fee_enabled',  'false'),
  ('shipping_fee_amount',   '0'),
  ('ai_provider_order',     '["groq","openai"]');

-- Only these keys are readable by the public storefront.
create view public.public_settings as
  select key, value
  from public.settings
  where key in ('store_name', 'currency', 'shipping_fee_enabled', 'shipping_fee_amount');

-- ---------------------------------------------------------------- audit log
create table public.audit_logs (
  id          uuid primary key default gen_random_uuid(),
  actor       text not null default 'admin',
  action      text not null,
  entity_type text,
  entity_id   text,
  metadata    jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now()
);
alter table public.audit_logs enable row level security;
create index audit_logs_created_at_idx on public.audit_logs (created_at desc);

create or replace function public.audit_logs_block_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'audit_logs is insert-only';
end;
$$;
create trigger audit_logs_no_update before update or delete on public.audit_logs
  for each row execute function public.audit_logs_block_change();

-- ---------------------------------------------------------------- rate limits
create table public.rate_limits (
  key          text not null,
  window_start timestamptz not null,
  count        integer not null default 0,
  primary key (key, window_start)
);
alter table public.rate_limits enable row level security;

-- Atomically counts one hit; returns true while the caller is within the limit.
create or replace function public.rate_limit_hit(
  p_key text, p_window_seconds integer, p_max integer
) returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_window timestamptz;
  v_count  integer;
begin
  v_window := to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds);
  insert into public.rate_limits as r (key, window_start, count)
  values (p_key, v_window, 1)
  on conflict (key, window_start) do update set count = r.count + 1
  returning r.count into v_count;
  -- keep the table small
  delete from public.rate_limits where window_start < now() - interval '1 day';
  return v_count <= p_max;
end;
$$;

-- ---------------------------------------------------------------- customers
create table public.customer_profiles (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  full_name  text,
  phone      text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.customer_profiles enable row level security;
create trigger customer_profiles_updated_at before update on public.customer_profiles
  for each row execute function public.set_updated_at();

create table public.customer_addresses (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users (id) on delete cascade,
  label      text,
  city       text not null,
  address    text not null,
  landmark   text,
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.customer_addresses enable row level security;
create index customer_addresses_user_idx on public.customer_addresses (user_id);
create trigger customer_addresses_updated_at before update on public.customer_addresses
  for each row execute function public.set_updated_at();

-- Create a profile automatically when a customer signs up.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.customer_profiles (user_id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'))
  on conflict (user_id) do nothing;
  return new;
end;
$$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------- policies
-- Customers see and change only their own rows.
create policy "own profile read"   on public.customer_profiles
  for select to authenticated using (user_id = (select auth.uid()));
create policy "own profile insert" on public.customer_profiles
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "own profile update" on public.customer_profiles
  for update to authenticated using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "own addresses read"   on public.customer_addresses
  for select to authenticated using (user_id = (select auth.uid()));
create policy "own addresses insert" on public.customer_addresses
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "own addresses update" on public.customer_addresses
  for update to authenticated using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
create policy "own addresses delete" on public.customer_addresses
  for delete to authenticated using (user_id = (select auth.uid()));

-- ---------------------------------------------------------------- privileges
-- No policies exist for settings, audit_logs or rate_limits, so browser roles read
-- nothing. Privileges are also removed as a second layer.
revoke all on public.settings, public.audit_logs, public.rate_limits from anon, authenticated;
revoke all on public.customer_profiles, public.customer_addresses from anon;
revoke update, delete on public.customer_profiles from authenticated;
grant update (full_name, phone) on public.customer_profiles to authenticated;
revoke execute on function public.rate_limit_hit(text, integer, integer) from public, anon, authenticated;
grant  execute on function public.rate_limit_hit(text, integer, integer) to service_role;
grant select on public.public_settings to anon, authenticated;
