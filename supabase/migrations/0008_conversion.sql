-- 0008_conversion.sql
-- Conversion features: product benefit bullets, free-shipping threshold, bundle tiers,
-- delivery estimate settings, post-purchase survey.
-- Run once in the Supabase SQL editor, after 0007_privacy_and_business.sql.

-- Product benefits: short bullet lines written by the owner (max 6).
alter table public.products
  add column benefits text[] not null default '{}'
  check (cardinality(benefits) <= 6);

create or replace view public.storefront_products as
  select p.id, p.title, p.slug, p.description, p.category_id, p.tags,
         p.seo_title, p.meta_description, p.published_at,
         (select min(v.selling_price) from public.product_variants v
           where v.product_id = p.id and v.is_available) as price_from,
         p.benefits
  from public.products p
  where p.status = 'published';
grant select on public.storefront_products to anon, authenticated;

-- Owner-controlled offers. All start switched off.
insert into public.settings (key, value) values
  ('free_shipping_threshold', '0'),
  ('bundle_tiers', '[]'),
  ('delivery_days_min', '0'),
  ('delivery_days_max', '0')
on conflict (key) do nothing;

create or replace view public.public_settings as
  select key, value from public.settings
  where key in ('store_name', 'currency', 'shipping_fee_enabled', 'shipping_fee_amount',
                'announcement_text', 'business_name', 'business_address', 'business_phone',
                'business_email', 'business_hours', 'free_shipping_threshold', 'bundle_tiers',
                'delivery_days_min', 'delivery_days_max');
grant select on public.public_settings to anon, authenticated;

alter table public.orders
  add column bundle_discount numeric(12, 2) not null default 0 check (bundle_discount >= 0);

-- create_order: bundle tiers and free shipping are applied here, in the same transaction.
-- Coupons now apply to the items subtotal AFTER the bundle discount. discount_amount is the
-- total of both discounts; bundle_discount is the bundle part.
drop function public.create_order(text, uuid, text, text, text, text, text, text, jsonb, jsonb, text);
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
  v_qty        integer := 0;
  v_bundle     numeric(12, 2) := 0;
  v_tiers      jsonb;
  v_free       numeric;
  v_base       numeric(12, 2);
  v_cdisc      numeric(12, 2) := 0;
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
    v_qty := v_qty + v_line.quantity;
  end loop;

  -- Bundle tiers: the best tier whose minimum quantity is reached.
  select value into v_tiers from public.settings where key = 'bundle_tiers';
  if v_tiers is not null and jsonb_typeof(v_tiers) = 'array' then
    select coalesce(max((t ->> 'percent')::numeric), 0) into v_bundle
      from jsonb_array_elements(v_tiers) t
     where (t ->> 'min_qty')::integer <= v_qty;
    v_bundle := round(v_subtotal * v_bundle / 100, 0);
  end if;
  v_base := v_subtotal - v_bundle;

  select value into v_enabled from public.settings where key = 'shipping_fee_enabled';
  select value into v_amount  from public.settings where key = 'shipping_fee_amount';
  if v_enabled = 'true'::jsonb and v_amount is not null then
    v_shipping := coalesce((v_amount #>> '{}')::numeric, 0);
  end if;
  -- Free shipping once the items (after bundle discount) reach the threshold; 0 = off.
  select coalesce((value #>> '{}')::numeric, 0) into v_free
    from public.settings where key = 'free_shipping_threshold';
  if coalesce(v_free, 0) > 0 and v_base >= v_free then v_shipping := 0; end if;

  v_code := nullif(upper(btrim(coalesce(p_coupon, ''))), '');
  if v_code is not null then
    select * into v_coupon from public.coupons where code = v_code for update;
    if not found or not v_coupon.is_active
       or (v_coupon.expires_at is not null and v_coupon.expires_at < now())
       or (v_coupon.max_uses is not null and v_coupon.used_count >= v_coupon.max_uses)
       or v_base < v_coupon.min_subtotal then
      raise exception 'invalid_coupon';
    end if;
    if v_coupon.kind = 'percent' then
      v_cdisc := round(v_base * v_coupon.value / 100, 0);
    else
      v_cdisc := v_coupon.value;
    end if;
    v_cdisc := least(v_cdisc, v_base);
    update public.coupons set used_count = used_count + 1 where id = v_coupon.id;
  end if;
  v_discount := v_bundle + v_cdisc;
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
      subtotal, shipping_fee_charged, discount_amount, bundle_discount, coupon_code, total, utm_source, utm_medium, utm_campaign, risk_flag, risk_reason
    ) values (
      p_idempotency_key, p_user_id, v_customer, btrim(p_name), p_phone, btrim(p_city), btrim(p_address),
      nullif(btrim(coalesce(p_landmark, '')), ''), nullif(btrim(coalesce(p_notes, '')), ''),
      v_subtotal, v_shipping, v_discount, v_bundle, v_code, v_total,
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

revoke execute on function public.create_order(text, uuid, text, text, text, text, text, text, jsonb, jsonb, text) from public, anon, authenticated;
grant execute on function public.create_order(text, uuid, text, text, text, text, text, text, jsonb, jsonb, text) to service_role;

-- Post-purchase survey: one optional answer per order, no personal data.
create table public.survey_responses (
  id         uuid primary key default gen_random_uuid(),
  order_id   uuid not null unique references public.orders (id) on delete cascade,
  source     text not null check (source in ('facebook_instagram', 'tiktok', 'youtube', 'google', 'friend_family', 'other')),
  comment    text check (comment is null or char_length(comment) <= 300),
  created_at timestamptz not null default now()
);
alter table public.survey_responses enable row level security;
revoke all on public.survey_responses from anon, authenticated;
grant all on public.survey_responses to service_role;

notify pgrst, 'reload schema';
