# Database

Status: **v0.2, updated 25 Dec 2026.** Migrations so far: `0001_foundation.sql` (Module 1), `0002_catalog.sql` (Module 2) and `0003_orders.sql` (Module 3) `0004_api_grants.sql` (server permissions on all tables, including future ones) `0005_category_images.sql` (optional category photo), `0006_admin_modules.sql` (suppliers, stock counts, coupons, reviews, content pages; `create_order` gains an optional coupon argument) `0007_privacy_and_business.sql` (business details, data requests, `anonymize_customer`) and `0008_conversion.sql` (product benefits, free-shipping threshold, bundle tiers, delivery days, `orders.bundle_discount`, `survey_responses`; replaces `create_order`). Later modules are design only.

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

## 1c. Orders (Module 3, `0003_orders.sql`)

| Table                  | Key columns                                                                                                                                                                                                                                                                                                                                                                                                                                                          | Notes                                            |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| `customers`            | `id`, `phone` (unique, `+923XXXXXXXXX`), `name`, `notes`                                                                                                                                                                                                                                                                                                                                                                                                             | Contact record per phone number, not an account  |
| `orders`               | `order_number` (`GS-1001`...), `idempotency_key` (unique), `user_id` (reserved for accounts), `status` (nine values), customer and delivery fields, `subtotal`, `shipping_fee_charged`, `total`, `confirmation_status`, `confirmed_at`, `confirmation_note`, `call_attempts`, `supplier_order_reference` (unique when set), courier and tracking fields, `actual_courier_cost`, `return_cost`, `other_cost`, `cancel_reason`, UTM fields, `risk_flag`, `risk_reason` | COD only                                         |
| `order_items`          | title, variant text, quantity, `unit_price`, `unit_supplier_cost`, `weight_grams`                                                                                                                                                                                                                                                                                                                                                                                    | Copied from the catalog when the order is placed |
| `order_status_history` | `from_status`, `to_status`, `note`, `created_at`                                                                                                                                                                                                                                                                                                                                                                                                                     | One row per change and per recorded call         |

All four tables are closed to browser roles, because order items carry supplier cost. They are reached only through server-side functions (service role only):

- `create_order`: one transaction. Re-prices every line from the database (the browser sends only variant ids and quantities), rejects unavailable or unpublished items, merges duplicate lines, adds the shipping fee from settings as its own amount, flags risky phones, and returns the existing order for a repeated idempotency key.
- `change_order_status`: enforces the allowed moves (pending_verification to confirmed, unverified or cancelled; unverified to confirmed or cancelled; confirmed to submitted_to_supplier or cancelled; submitted_to_supplier to dispatched or cancelled; dispatched to delivered, refused or returned; refused or delivered to returned). Needs an HHC reference before submitted_to_supplier, a courier before dispatched, and a reason to cancel.
- `record_call_outcome`: confirmed, no answer or denied. No answer or denied moves a pending order to unverified; a later call can still confirm.
- `track_order`: order number plus phone returns customer-safe fields only (no costs, notes, risk or supplier data).

## 2. Later modules (design)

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
