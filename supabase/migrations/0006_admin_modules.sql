-- 0006_admin_modules.sql
-- Modules 9-16: suppliers, stock counts, coupons, verified reviews, content pages.
-- Run once in the Supabase SQL editor, after 0005_category_images.sql.
-- Everything here is closed to browser roles; only the server (service role) uses it,
-- except the two public views at the end.

-- ---------------------------------------------------------------- suppliers
create table public.suppliers (
  id         uuid primary key default gen_random_uuid(),
  name       text not null unique check (char_length(name) between 2 and 100),
  phone      text,
  notes      text,
  is_active  boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.suppliers enable row level security;
create trigger suppliers_updated_at before update on public.suppliers
  for each row execute function public.set_updated_at();
alter table public.products add column supplier_id uuid references public.suppliers (id) on delete set null;
create index products_supplier_idx on public.products (supplier_id);

-- ---------------------------------------------------------------- stock counts
-- Optional, manual. null = not tracked. Orders do not change it automatically.
alter table public.product_variants
  add column stock_quantity integer check (stock_quantity is null or stock_quantity >= 0),
  add column low_stock_threshold integer not null default 3 check (low_stock_threshold >= 0);

-- ---------------------------------------------------------------- coupons
create table public.coupons (
  id           uuid primary key default gen_random_uuid(),
  code         text not null unique check (code = upper(code) and code ~ '^[A-Z0-9_-]{3,30}$'),
  kind         text not null check (kind in ('percent', 'fixed')),
  value        numeric(12, 2) not null check (value > 0),
  min_subtotal numeric(12, 2) not null default 0 check (min_subtotal >= 0),
  max_uses     integer check (max_uses is null or max_uses > 0),
  used_count   integer not null default 0,
  expires_at   timestamptz,
  is_active    boolean not null default true,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  check (kind <> 'percent' or value <= 100)
);
alter table public.coupons enable row level security;
create trigger coupons_updated_at before update on public.coupons
  for each row execute function public.set_updated_at();

alter table public.orders
  add column discount_amount numeric(12, 2) not null default 0 check (discount_amount >= 0),
  add column coupon_code text;

-- Display-only check used by the cart: returns the discount for a subtotal, or null.
create or replace function public.preview_coupon(p_code text, p_subtotal numeric)
returns numeric
language plpgsql
security definer
stable
set search_path = ''
as $$
declare c record; d numeric;
begin
  select * into c from public.coupons where code = upper(btrim(coalesce(p_code, '')));
  if not found or not c.is_active
     or (c.expires_at is not null and c.expires_at < now())
     or (c.max_uses is not null and c.used_count >= c.max_uses)
     or p_subtotal < c.min_subtotal then
    return null;
  end if;
  d := case when c.kind = 'percent' then round(p_subtotal * c.value / 100, 0) else c.value end;
  return least(d, p_subtotal);
end;
$$;

-- create_order now accepts an optional coupon code (same function, one new argument).
drop function public.create_order(text, uuid, text, text, text, text, text, text, jsonb, jsonb);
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
  p_utm             jsonb default '{}'::jsonb,
  p_coupon          text default null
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
  v_discount   numeric(12, 2) := 0;
  v_coupon     record;
  v_code       text;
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
  v_code := nullif(upper(btrim(coalesce(p_coupon, ''))), '');
  if v_code is not null then
    select * into v_coupon from public.coupons where code = v_code for update;
    if not found or not v_coupon.is_active
       or (v_coupon.expires_at is not null and v_coupon.expires_at < now())
       or (v_coupon.max_uses is not null and v_coupon.used_count >= v_coupon.max_uses)
       or v_subtotal < v_coupon.min_subtotal then
      raise exception 'invalid_coupon';
    end if;
    if v_coupon.kind = 'percent' then
      v_discount := round(v_subtotal * v_coupon.value / 100, 0);
    else
      v_discount := v_coupon.value;
    end if;
    v_discount := least(v_discount, v_subtotal);
    update public.coupons set used_count = used_count + 1 where id = v_coupon.id;
  end if;
  v_total := v_subtotal - v_discount + v_shipping;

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
      subtotal, shipping_fee_charged, discount_amount, coupon_code, total, utm_source, utm_medium, utm_campaign, risk_flag, risk_reason
    ) values (
      p_idempotency_key, p_user_id, v_customer, btrim(p_name), p_phone, btrim(p_city), btrim(p_address),
      nullif(btrim(coalesce(p_landmark, '')), ''), nullif(btrim(coalesce(p_notes, '')), ''),
      v_subtotal, v_shipping, v_discount, v_code, v_total,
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

-- track_order now also reports the discount.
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
    'discount', o.discount_amount,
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

-- ---------------------------------------------------------------- reviews
-- Only a customer with a delivered order containing the product can review it,
-- proven by order number + phone. Reviews are hidden until the owner approves them.
create table public.reviews (
  id            uuid primary key default gen_random_uuid(),
  product_id    uuid not null references public.products (id) on delete cascade,
  order_id      uuid not null references public.orders (id) on delete cascade,
  customer_name text not null,
  rating        integer not null check (rating between 1 and 5),
  body          text not null check (char_length(body) between 5 and 1000),
  status        text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at    timestamptz not null default now(),
  unique (order_id, product_id)
);
alter table public.reviews enable row level security;
create index reviews_product_idx on public.reviews (product_id, status);

create or replace function public.submit_review(
  p_product_id uuid, p_order_number text, p_phone text, p_rating integer, p_body text
) returns void
language plpgsql
security definer
set search_path = ''
as $$
declare o record;
begin
  select * into o from public.orders
   where order_number = upper(btrim(p_order_number)) and customer_phone = p_phone and status = 'delivered';
  if not found then raise exception 'review_not_allowed'; end if;
  if not exists (select 1 from public.order_items where order_id = o.id and product_id = p_product_id) then
    raise exception 'review_not_allowed';
  end if;
  if p_rating is null or p_rating not between 1 and 5 then raise exception 'invalid_review'; end if;
  if p_body is null or char_length(btrim(p_body)) not between 5 and 1000 then raise exception 'invalid_review'; end if;
  begin
    insert into public.reviews (product_id, order_id, customer_name, rating, body)
    values (p_product_id, o.id, split_part(btrim(o.customer_name), ' ', 1), p_rating, btrim(p_body));
  exception when unique_violation then
    raise exception 'review_exists';
  end;
end;
$$;

-- ---------------------------------------------------------------- content pages
create table public.content_pages (
  id           uuid primary key default gen_random_uuid(),
  slug         text not null unique check (slug ~ '^[a-z0-9-]{2,60}$'),
  title        text not null check (char_length(title) between 2 and 120),
  body         text not null default '',
  is_published boolean not null default false,
  sort_order   integer not null default 0,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
alter table public.content_pages enable row level security;
create trigger content_pages_updated_at before update on public.content_pages
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------- public views
create view public.storefront_reviews as
  select r.id, r.product_id, r.customer_name, r.rating, r.body, r.created_at
  from public.reviews r
  join public.products p on p.id = r.product_id
  where r.status = 'approved' and p.status = 'published';

create view public.storefront_pages as
  select slug, title, body, sort_order from public.content_pages where is_published;

create or replace view public.public_settings as
  select key, value from public.settings
  where key in ('store_name', 'currency', 'shipping_fee_enabled', 'shipping_fee_amount', 'announcement_text');

insert into public.settings (key, value) values ('announcement_text', '""') on conflict (key) do nothing;

-- ---------------------------------------------------------------- privileges
revoke all on public.suppliers, public.coupons, public.reviews, public.content_pages from anon, authenticated;
grant select on public.storefront_reviews, public.storefront_pages, public.public_settings to anon, authenticated;
revoke execute on function public.create_order(text, uuid, text, text, text, text, text, text, jsonb, jsonb, text) from public, anon, authenticated;
revoke execute on function public.preview_coupon(text, numeric) from public, anon, authenticated;
revoke execute on function public.submit_review(uuid, text, text, integer, text) from public, anon, authenticated;
revoke execute on function public.track_order(text, text) from public, anon, authenticated;
grant execute on function public.create_order(text, uuid, text, text, text, text, text, text, jsonb, jsonb, text) to service_role;
grant execute on function public.preview_coupon(text, numeric) to service_role;
grant execute on function public.submit_review(uuid, text, text, integer, text) to service_role;
grant execute on function public.track_order(text, text) to service_role;
grant all on public.suppliers, public.coupons, public.reviews, public.content_pages to service_role;

notify pgrst, 'reload schema';
