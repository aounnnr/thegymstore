-- 0003_orders.sql
-- Module 3: customers (contact records), orders, order items, status history,
-- and the atomic functions that create and move orders.
-- Run once in the Supabase SQL editor, after 0002_catalog.sql.
-- Every table and function here is closed to browser roles. Only the server
-- (service role) can use them, so supplier costs on orders never leave the server.

-- ---------------------------------------------------------------- customers
create table public.customers (
  id         uuid primary key default gen_random_uuid(),
  phone      text not null unique check (phone ~ '^\+923[0-9]{9}$'),
  name       text,
  notes      text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.customers enable row level security;
create trigger customers_updated_at before update on public.customers
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------- orders
create sequence public.order_number_seq start 1001;

create table public.orders (
  id                       uuid primary key default gen_random_uuid(),
  order_number             text not null unique default ('GS-' || nextval('public.order_number_seq')),
  idempotency_key          text not null unique,
  user_id                  uuid references auth.users (id) on delete set null,
  customer_id              uuid not null references public.customers (id),
  status                   text not null default 'pending_verification' check (status in (
    'pending_verification', 'unverified', 'confirmed', 'submitted_to_supplier',
    'dispatched', 'delivered', 'cancelled', 'refused', 'returned')),
  payment_method           text not null default 'cod' check (payment_method = 'cod'),
  customer_name            text not null check (char_length(customer_name) between 2 and 100),
  customer_phone           text not null check (customer_phone ~ '^\+923[0-9]{9}$'),
  city                     text not null check (char_length(city) between 2 and 80),
  address                  text not null check (char_length(address) between 5 and 400),
  landmark                 text,
  notes                    text,
  subtotal                 numeric(12, 2) not null check (subtotal >= 0),
  shipping_fee_charged     numeric(12, 2) not null default 0 check (shipping_fee_charged >= 0),
  total                    numeric(12, 2) not null check (total >= 0),
  confirmation_status      text not null default 'pending' check (confirmation_status in ('pending', 'confirmed', 'no_answer', 'denied')),
  confirmed_at             timestamptz,
  confirmation_note        text,
  call_attempts            integer not null default 0,
  supplier_order_reference text,
  courier_name             text,
  tracking_number          text,
  tracking_url             text,
  actual_courier_cost      numeric(12, 2) check (actual_courier_cost is null or actual_courier_cost >= 0),
  return_cost              numeric(12, 2) check (return_cost is null or return_cost >= 0),
  other_cost               numeric(12, 2) check (other_cost is null or other_cost >= 0),
  cancel_reason            text,
  utm_source               text,
  utm_medium               text,
  utm_campaign             text,
  risk_flag                boolean not null default false,
  risk_reason              text,
  created_at               timestamptz not null default now(),
  updated_at               timestamptz not null default now()
);
alter table public.orders enable row level security;
create unique index orders_supplier_reference_key on public.orders (supplier_order_reference)
  where supplier_order_reference is not null and supplier_order_reference <> '';
create index orders_status_idx on public.orders (status, created_at desc);
create index orders_phone_idx on public.orders (customer_phone);
create index orders_customer_idx on public.orders (customer_id);
create index orders_user_idx on public.orders (user_id);
create trigger orders_updated_at before update on public.orders
  for each row execute function public.set_updated_at();

create table public.order_items (
  id                 uuid primary key default gen_random_uuid(),
  order_id           uuid not null references public.orders (id) on delete cascade,
  product_id         uuid references public.products (id) on delete set null,
  variant_id         uuid references public.product_variants (id) on delete set null,
  title_snapshot     text not null,
  variant_snapshot   text not null default '',
  quantity           integer not null check (quantity between 1 and 10),
  unit_price         numeric(12, 2) not null check (unit_price >= 0),
  unit_supplier_cost numeric(12, 2),
  weight_grams       integer
);
alter table public.order_items enable row level security;
create index order_items_order_idx on public.order_items (order_id);

create table public.order_status_history (
  id          uuid primary key default gen_random_uuid(),
  order_id    uuid not null references public.orders (id) on delete cascade,
  from_status text,
  to_status   text not null,
  note        text,
  created_at  timestamptz not null default now()
);
alter table public.order_status_history enable row level security;
create index order_status_history_order_idx on public.order_status_history (order_id, created_at);

-- ---------------------------------------------------------------- create_order
-- Prices come from the database, never from the browser. Everything happens in one
-- transaction, and the same idempotency key always returns the same order.
create or replace function public.create_order(
  p_idempotency_key text,
  p_user_id         uuid,
  p_name            text,
  p_phone           text,
  p_city            text,
  p_address         text,
  p_landmark        text,
  p_notes           text,
  p_items           jsonb,
  p_utm             jsonb default '{}'::jsonb
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_existing   record;
  v_line       record;
  v_var        record;
  v_subtotal   numeric(12, 2) := 0;
  v_shipping   numeric(12, 2) := 0;
  v_total      numeric(12, 2);
  v_customer   uuid;
  v_order      record;
  v_prior      integer;
  v_open       integer;
  v_flag       boolean := false;
  v_reason     text;
  v_enabled    jsonb;
  v_amount     jsonb;
  v_lines      jsonb;
begin
  if p_idempotency_key is null or char_length(p_idempotency_key) < 8 then
    raise exception 'invalid_request';
  end if;

  select id, order_number, total into v_existing from public.orders where idempotency_key = p_idempotency_key;
  if found then
    return jsonb_build_object('order_id', v_existing.id, 'order_number', v_existing.order_number,
                              'total', v_existing.total, 'created', false);
  end if;

  if p_phone is null or p_phone !~ '^\+923[0-9]{9}$' then raise exception 'invalid_phone'; end if;
  if p_name is null or char_length(btrim(p_name)) < 2 then raise exception 'invalid_name'; end if;
  if p_city is null or char_length(btrim(p_city)) < 2 then raise exception 'invalid_address'; end if;
  if p_address is null or char_length(btrim(p_address)) < 5 then raise exception 'invalid_address'; end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) not between 1 and 20 then
    raise exception 'empty_cart';
  end if;

  -- Merge duplicate variants, check quantities.
  select jsonb_agg(jsonb_build_object('variant_id', m.variant_id, 'quantity', m.quantity))
    into v_lines
  from (
    select (e ->> 'variant_id')::uuid as variant_id, coalesce(sum((e ->> 'quantity')::integer), 0) as quantity
    from jsonb_array_elements(p_items) e group by 1
  ) m;

  for v_line in select * from jsonb_to_recordset(v_lines) as l(variant_id uuid, quantity integer) loop
    if v_line.variant_id is null or v_line.quantity < 1 or v_line.quantity > 10 then
      raise exception 'invalid_quantity';
    end if;
    select v.selling_price into v_var
    from public.product_variants v join public.products p on p.id = v.product_id
    where v.id = v_line.variant_id and v.is_available and p.status = 'published';
    if not found then raise exception 'item_unavailable'; end if;
    v_subtotal := v_subtotal + v_var.selling_price * v_line.quantity;
  end loop;

  select value into v_enabled from public.settings where key = 'shipping_fee_enabled';
  select value into v_amount  from public.settings where key = 'shipping_fee_amount';
  if v_enabled = 'true'::jsonb and v_amount is not null then
    v_shipping := coalesce((v_amount #>> '{}')::numeric, 0);
  end if;
  v_total := v_subtotal + v_shipping;

  insert into public.customers (phone, name) values (p_phone, btrim(p_name))
  on conflict (phone) do update set name = excluded.name
  returning id into v_customer;

  select count(*) into v_prior from public.orders
   where customer_phone = p_phone and status in ('unverified', 'refused', 'returned', 'cancelled');
  select count(*) into v_open from public.orders
   where customer_phone = p_phone and status = 'pending_verification' and created_at > now() - interval '1 day';
  if v_prior > 0 then
    v_flag := true; v_reason := v_prior || ' earlier unverified, refused, returned or cancelled order(s)';
  end if;
  if v_open >= 2 then
    v_flag := true; v_reason := coalesce(v_reason || '; ', '') || v_open || ' other open orders in the last 24 hours';
  end if;

  begin
    insert into public.orders (
      idempotency_key, user_id, customer_id, customer_name, customer_phone, city, address, landmark, notes,
      subtotal, shipping_fee_charged, total, utm_source, utm_medium, utm_campaign, risk_flag, risk_reason
    ) values (
      p_idempotency_key, p_user_id, v_customer, btrim(p_name), p_phone, btrim(p_city), btrim(p_address),
      nullif(btrim(coalesce(p_landmark, '')), ''), nullif(btrim(coalesce(p_notes, '')), ''),
      v_subtotal, v_shipping, v_total,
      left(p_utm ->> 'utm_source', 100), left(p_utm ->> 'utm_medium', 100), left(p_utm ->> 'utm_campaign', 100),
      v_flag, v_reason
    ) returning id, order_number into v_order;
  exception when unique_violation then
    select id, order_number, total into v_existing from public.orders where idempotency_key = p_idempotency_key;
    if found then
      return jsonb_build_object('order_id', v_existing.id, 'order_number', v_existing.order_number,
                                'total', v_existing.total, 'created', false);
    end if;
    raise;
  end;

  insert into public.order_items (order_id, product_id, variant_id, title_snapshot, variant_snapshot,
                                  quantity, unit_price, unit_supplier_cost, weight_grams)
  select v_order.id, p.id, v.id, p.title,
         coalesce((select string_agg(k || ': ' || val, ', ' order by k) from jsonb_each_text(v.options) as o(k, val)), ''),
         l.quantity, v.selling_price, v.supplier_cost, v.weight_grams
  from jsonb_to_recordset(v_lines) as l(variant_id uuid, quantity integer)
  join public.product_variants v on v.id = l.variant_id
  join public.products p on p.id = v.product_id;

  insert into public.order_status_history (order_id, from_status, to_status, note)
  values (v_order.id, null, 'pending_verification', 'Order placed');

  return jsonb_build_object('order_id', v_order.id, 'order_number', v_order.order_number,
                            'total', v_total, 'created', true);
end;
$$;

-- ---------------------------------------------------------------- change_order_status
create or replace function public.change_order_status(
  p_order_id uuid, p_to text, p_note text default null
) returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  o       record;
  allowed text[];
begin
  select * into o from public.orders where id = p_order_id for update;
  if not found then raise exception 'order_not_found'; end if;

  allowed := case o.status
    when 'pending_verification' then array['confirmed', 'unverified', 'cancelled']
    when 'unverified'           then array['confirmed', 'cancelled']
    when 'confirmed'            then array['submitted_to_supplier', 'cancelled']
    when 'submitted_to_supplier' then array['dispatched', 'cancelled']
    when 'dispatched'           then array['delivered', 'refused', 'returned']
    when 'refused'              then array['returned']
    when 'delivered'            then array['returned']
    else array[]::text[]
  end;
  if not (p_to = any (allowed)) then raise exception 'invalid_transition'; end if;

  if p_to = 'submitted_to_supplier' and btrim(coalesce(o.supplier_order_reference, '')) = '' then
    raise exception 'supplier_reference_required';
  end if;
  if p_to = 'dispatched' and btrim(coalesce(o.courier_name, '')) = '' then
    raise exception 'courier_required';
  end if;
  if p_to = 'cancelled' and btrim(coalesce(p_note, '')) = '' then
    raise exception 'cancel_reason_required';
  end if;

  update public.orders set
    status = p_to,
    confirmation_status = case when p_to = 'confirmed' then 'confirmed' else confirmation_status end,
    confirmed_at = case when p_to = 'confirmed' then coalesce(confirmed_at, now()) else confirmed_at end,
    cancel_reason = case when p_to = 'cancelled' then btrim(p_note) else cancel_reason end
  where id = p_order_id;

  insert into public.order_status_history (order_id, from_status, to_status, note)
  values (p_order_id, o.status, p_to, nullif(btrim(coalesce(p_note, '')), ''));
end;
$$;

-- ---------------------------------------------------------------- record_call_outcome
create or replace function public.record_call_outcome(
  p_order_id uuid, p_outcome text, p_note text default null
) returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  o record;
  v_note text := nullif(btrim(coalesce(p_note, '')), '');
begin
  if p_outcome not in ('confirmed', 'no_answer', 'denied') then raise exception 'invalid_outcome'; end if;
  select * into o from public.orders where id = p_order_id for update;
  if not found then raise exception 'order_not_found'; end if;
  if o.status not in ('pending_verification', 'unverified') then raise exception 'invalid_transition'; end if;

  update public.orders set
    call_attempts = call_attempts + 1,
    confirmation_status = p_outcome,
    confirmation_note = v_note
  where id = p_order_id;

  if p_outcome = 'confirmed' then
    perform public.change_order_status(p_order_id, 'confirmed', 'Confirmed by phone' || coalesce(': ' || v_note, ''));
  else
    insert into public.order_status_history (order_id, from_status, to_status, note)
    values (p_order_id, o.status, o.status,
            case p_outcome when 'no_answer' then 'Call: no answer' else 'Call: customer denied the order' end
            || coalesce(': ' || v_note, ''));
    if o.status = 'pending_verification' then
      perform public.change_order_status(p_order_id, 'unverified', 'Not confirmed by phone');
    end if;
  end if;
end;
$$;

-- ---------------------------------------------------------------- track_order
-- Public tracking by order number + phone. Returns customer-safe fields only.
create or replace function public.track_order(p_order_number text, p_phone text)
returns jsonb
language plpgsql
security definer
stable
set search_path = ''
as $$
declare
  o record;
begin
  select * into o from public.orders
   where order_number = upper(btrim(p_order_number)) and customer_phone = p_phone;
  if not found then return null; end if;
  return jsonb_build_object(
    'order_number', o.order_number,
    'status', o.status,
    'placed_at', o.created_at,
    'subtotal', o.subtotal,
    'shipping_fee', o.shipping_fee_charged,
    'total', o.total,
    'city', o.city,
    'courier_name', o.courier_name,
    'tracking_number', o.tracking_number,
    'tracking_url', o.tracking_url,
    'items', coalesce((select jsonb_agg(jsonb_build_object(
        'title', i.title_snapshot, 'variant', i.variant_snapshot, 'quantity', i.quantity, 'unit_price', i.unit_price)
        order by i.title_snapshot) from public.order_items i where i.order_id = o.id), '[]'::jsonb),
    'history', coalesce((select jsonb_agg(jsonb_build_object('status', h.to_status, 'at', h.created_at)
        order by h.created_at) from public.order_status_history h
        where h.order_id = o.id and h.from_status is distinct from h.to_status), '[]'::jsonb)
  );
end;
$$;

-- ---------------------------------------------------------------- privileges
revoke all on public.customers, public.orders, public.order_items, public.order_status_history from anon, authenticated;
revoke all on sequence public.order_number_seq from anon, authenticated;

revoke execute on function public.create_order(text, uuid, text, text, text, text, text, text, jsonb, jsonb) from public, anon, authenticated;
revoke execute on function public.change_order_status(uuid, text, text) from public, anon, authenticated;
revoke execute on function public.record_call_outcome(uuid, text, text) from public, anon, authenticated;
revoke execute on function public.track_order(text, text) from public, anon, authenticated;
grant execute on function public.create_order(text, uuid, text, text, text, text, text, text, jsonb, jsonb) to service_role;
grant execute on function public.change_order_status(uuid, text, text) to service_role;
grant execute on function public.record_call_outcome(uuid, text, text) to service_role;
grant execute on function public.track_order(text, text) to service_role;
