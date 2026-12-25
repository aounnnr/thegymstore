# Database

Status: **v0.2, updated 25 Dec 2026.** Migrations so far: `0001_foundation.sql` (Module 1) and `0002_catalog.sql` (Module 2). Later modules are design only.

Conventions: UUID primary keys, `created_at`/`updated_at`, money `numeric(12,2)` PKR, foreign keys indexed, schema changes only through numbered files in `supabase/migrations/`, Row Level Security enabled on every table.

## 1. Foundation (Module 1)

| Table                | Key columns                                                                                         | Notes                                                                |
| -------------------- | --------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| `settings`           | `key` (pk), `value` jsonb                                                                           | Shipping on/off and amount, store name, AI provider order and models |
| `audit_logs`         | `id`, `actor` (text, "admin"), `action`, `entity_type`, `entity_id`, `metadata` jsonb, `created_at` | Insert-only; never stores secrets                                    |
| `rate_limits`        | `key`, `window_start`, `count`                                                                      | Postgres rate limiting, including admin login attempts               |
| `customer_profiles`  | `user_id` (pk, references auth.users), `full_name`, `phone`                                         | Created for customers who sign up                                    |
| `customer_addresses` | `id`, `user_id`, `label`, `city`, `address`, `landmark`, `is_default`                               | Saved addresses                                                      |

## 1b. Catalog (Module 2, `0002_catalog.sql`)

| Table              | Key columns                                                                                                                                                                                                              | Notes                                                |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------- |
| `categories`       | `id`, `name`, `slug` (unique), `parent_id`, `sort_order`, `is_active`                                                                                                                                                    | Hidden when inactive                                 |
| `products`         | `id`, `title`, `slug` (unique), `description`, `status` (draft, published, archived), `category_id`, `tags`, `seo_title`, `meta_description`, `supplier_name`, `supplier_reference`, `fulfillment_notes`, `published_at` | `published_at` is set automatically on first publish |
| `product_variants` | `id`, `product_id`, `sku`, `options` jsonb, `selling_price`, `compare_at_price`, `supplier_cost`, `weight_grams`, `is_available`, `sort_order`                                                                           | Prices must be 0 or more                             |
| `product_images`   | `id`, `product_id`, `variant_id`, `storage_path`, `alt_text`, `sort_order`                                                                                                                                               | Files live in the public `product-images` bucket     |
| `ai_generations`   | `id`, `feature`, `provider`, `model`, `status`, `error_code`, token counts, `product_id`                                                                                                                                 | No prompt text, no customer data                     |

Public views (the only catalog data the browser can read): `storefront_categories`, `storefront_products` (with `price_from`, the cheapest available variant), `storefront_variants`, `storefront_images`. They show only published products and leave out supplier name, supplier reference, fulfilment notes, supplier cost and weight. Base tables are closed to browser roles. Image uploads and deletes happen only through the server.

## 2. Later modules (design)

**Orders:**

- `customers`: contact record keyed by normalised phone, with notes.
- `orders`: order number, idempotency key, optional `user_id`, `customer_id`, status (nine values), delivery fields, `subtotal`, `shipping_fee_charged`, `total`, confirmation fields (`confirmation_status`, `confirmed_at`, `confirmation_note`, `call_attempts`), HHC reference (unique when set), courier, tracking, actual courier cost, return cost, other cost, cancel reason, UTM fields, `risk_flag`.
- `order_items`: snapshots of title, price, supplier cost, weight.
- `order_status_history`: from, to, note, time.

**Money:** `expenses`, analytics views.

Not created: roles, permissions, `admin_profiles`, `order_verifications`, `webhook_events`, supplier tables, sync jobs, carts.

## 3. Row Level Security

| Data                                  | Anonymous | Signed-in customer            | Server (service role) |
| ------------------------------------- | --------- | ----------------------------- | --------------------- |
| `settings`                            | none      | none                          | full                  |
| `audit_logs`                          | none      | none                          | insert, read          |
| `rate_limits`                         | none      | none                          | full                  |
| `customer_profiles`                   | none      | own row: read, insert, update | full                  |
| `customer_addresses`                  | none      | own rows: full                | full                  |
| Catalog base tables, `ai_generations` | none      | none                          | full                  |
| `storefront_*` views                  | read      | read                          | read                  |
| Orders and customers (later)          | none      | own orders: read              | full                  |

The admin never uses a database login: the Next.js server checks the admin cookie and then uses the service-role key. Public store settings (shipping fee, store name) are exposed through a narrow view or server route, not by opening the table.

RLS tests run on a local Postgres with stand-in `anon`, `authenticated` and `service_role` roles and an `auth.uid()` stub, and check every row of the table above.
