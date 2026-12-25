-- 0002_catalog.sql
-- Module 2: categories, products, variants, images, AI usage log, storefront views.
-- Run once in the Supabase SQL editor, after 0001_foundation.sql.
-- Base tables are closed to browser roles. The public store reads only the
-- storefront_* views, which leave out supplier cost, supplier name, supplier
-- reference and fulfilment notes.

-- ---------------------------------------------------------------- categories
create table public.categories (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  slug       text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  parent_id  uuid references public.categories (id) on delete set null,
  sort_order integer not null default 0,
  is_active  boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.categories enable row level security;
create index categories_parent_idx on public.categories (parent_id);
create trigger categories_updated_at before update on public.categories
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------- products
create table public.products (
  id                 uuid primary key default gen_random_uuid(),
  title              text not null,
  slug               text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  description        text not null default '',
  status             text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  category_id        uuid references public.categories (id) on delete set null,
  tags               text[] not null default '{}',
  seo_title          text,
  meta_description   text,
  supplier_name      text,
  supplier_reference text,
  fulfillment_notes  text,
  published_at       timestamptz,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);
alter table public.products enable row level security;
create index products_category_idx on public.products (category_id);
create index products_status_idx on public.products (status);
create trigger products_updated_at before update on public.products
  for each row execute function public.set_updated_at();

create or replace function public.products_set_published_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status = 'published' and new.published_at is null then
    new.published_at := now();
  end if;
  return new;
end;
$$;
create trigger products_published_at before insert or update on public.products
  for each row execute function public.products_set_published_at();

-- ---------------------------------------------------------------- variants
create table public.product_variants (
  id              uuid primary key default gen_random_uuid(),
  product_id      uuid not null references public.products (id) on delete cascade,
  sku             text unique,
  options         jsonb not null default '{}'::jsonb,
  selling_price   numeric(12, 2) not null check (selling_price >= 0),
  compare_at_price numeric(12, 2) check (compare_at_price is null or compare_at_price >= 0),
  supplier_cost   numeric(12, 2) check (supplier_cost is null or supplier_cost >= 0),
  weight_grams    integer check (weight_grams is null or weight_grams >= 0),
  is_available    boolean not null default true,
  sort_order      integer not null default 0,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
alter table public.product_variants enable row level security;
create index product_variants_product_idx on public.product_variants (product_id);
create trigger product_variants_updated_at before update on public.product_variants
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------- images
create table public.product_images (
  id           uuid primary key default gen_random_uuid(),
  product_id   uuid not null references public.products (id) on delete cascade,
  variant_id   uuid references public.product_variants (id) on delete set null,
  storage_path text not null,
  alt_text     text,
  sort_order   integer not null default 0,
  created_at   timestamptz not null default now()
);
alter table public.product_images enable row level security;
create index product_images_product_idx on public.product_images (product_id);

-- ---------------------------------------------------------------- AI usage log
create table public.ai_generations (
  id            uuid primary key default gen_random_uuid(),
  feature       text not null,
  provider      text,
  model         text,
  status        text not null check (status in ('success', 'failed')),
  error_code    text,
  input_tokens  integer,
  output_tokens integer,
  product_id    uuid references public.products (id) on delete set null,
  created_at    timestamptz not null default now()
);
alter table public.ai_generations enable row level security;
create index ai_generations_created_idx on public.ai_generations (created_at desc);

-- ---------------------------------------------------------------- storefront views
-- Views run with the owner's rights, so they bypass the closed base tables on purpose
-- and expose only the columns and rows listed here.
create view public.storefront_categories as
  select id, name, slug, parent_id, sort_order
  from public.categories
  where is_active;

create view public.storefront_products as
  select p.id, p.title, p.slug, p.description, p.category_id, p.tags,
         p.seo_title, p.meta_description, p.published_at,
         (select min(v.selling_price) from public.product_variants v
           where v.product_id = p.id and v.is_available) as price_from
  from public.products p
  where p.status = 'published';

create view public.storefront_variants as
  select v.id, v.product_id, v.sku, v.options, v.selling_price, v.compare_at_price,
         v.is_available, v.sort_order
  from public.product_variants v
  join public.products p on p.id = v.product_id
  where p.status = 'published';

create view public.storefront_images as
  select i.id, i.product_id, i.variant_id, i.storage_path, i.alt_text, i.sort_order
  from public.product_images i
  join public.products p on p.id = i.product_id
  where p.status = 'published';

-- ---------------------------------------------------------------- privileges
revoke all on public.categories, public.products, public.product_variants,
              public.product_images, public.ai_generations from anon, authenticated;
grant select on public.storefront_categories, public.storefront_products,
                public.storefront_variants, public.storefront_images to anon, authenticated;

-- ---------------------------------------------------------------- image storage
-- Public bucket: anyone can view an image by its address. Uploads and deletes
-- happen only through the server (service role); no upload policy exists for browsers.
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do nothing;
