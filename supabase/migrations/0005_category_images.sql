-- Module 7: an optional photo per category, shown on the storefront home page.
-- The file itself lives in the existing public product-images bucket under categories/<id>/.
alter table public.categories add column image_path text;

-- Same columns as before plus image_path at the end (replace keeps the existing grants).
create or replace view public.storefront_categories as
  select id, name, slug, parent_id, sort_order, image_path
  from public.categories
  where is_active;

notify pgrst, 'reload schema';
