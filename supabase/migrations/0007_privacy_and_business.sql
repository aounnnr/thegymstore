-- 0007_privacy_and_business.sql
-- Business contact details (public), data-deletion requests, and customer anonymisation.
-- Run once in the Supabase SQL editor, after 0006_admin_modules.sql.

-- Business details are optional settings, shown on /contact and the footer only when filled in.
insert into public.settings (key, value) values
  ('business_name', '""'),
  ('business_address', '""'),
  ('business_phone', '""'),
  ('business_email', '""'),
  ('business_hours', '""')
on conflict (key) do nothing;

create or replace view public.public_settings as
  select key, value from public.settings
  where key in ('store_name', 'currency', 'shipping_fee_enabled', 'shipping_fee_amount',
                'announcement_text', 'business_name', 'business_address', 'business_phone',
                'business_email', 'business_hours');
grant select on public.public_settings to anon, authenticated;

-- Requests to delete or export personal data. The owner phones the customer to confirm
-- identity (same as order verification), then acts on it from the admin panel.
create table public.data_requests (
  id         uuid primary key default gen_random_uuid(),
  kind       text not null check (kind in ('delete', 'export')),
  name       text not null check (char_length(name) between 2 and 100),
  phone      text not null check (phone ~ '^\+923[0-9]{9}$'),
  email      text,
  note       text,
  status     text not null default 'open' check (status in ('open', 'done', 'rejected')),
  created_at timestamptz not null default now()
);
alter table public.data_requests enable row level security;
revoke all on public.data_requests from anon, authenticated;
grant all on public.data_requests to service_role;

-- Removes personal details but keeps the order rows (amounts, items, status) for accounting.
-- Refuses while the customer has an order still in progress.
create or replace function public.anonymize_customer(p_customer_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_placeholder text;
begin
  if not exists (select 1 from public.customers where id = p_customer_id) then
    raise exception 'customer_not_found';
  end if;
  if exists (
    select 1 from public.orders
     where customer_id = p_customer_id
       and status in ('pending_verification', 'confirmed', 'submitted_to_supplier', 'dispatched')
  ) then
    raise exception 'active_orders';
  end if;
  v_placeholder := '+923' || lpad((abs(hashtext(p_customer_id::text)) % 1000000000)::text, 9, '0');
  update public.orders
     set customer_name = 'Deleted customer', customer_phone = v_placeholder,
         address = 'Deleted', landmark = null, notes = null, user_id = null
   where customer_id = p_customer_id;
  update public.customers set name = null, notes = null, phone = v_placeholder
   where id = p_customer_id;
end;
$$;
revoke execute on function public.anonymize_customer(uuid) from public, anon, authenticated;
grant execute on function public.anonymize_customer(uuid) to service_role;

notify pgrst, 'reload schema';
