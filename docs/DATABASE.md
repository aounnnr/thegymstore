# Database

Status: **v0.2, updated 25 Dec 2026.** Module 1 migrations cover the "Foundation" tables only; the rest is design for later modules.

Conventions: UUID primary keys, `created_at`/`updated_at`, money `numeric(12,2)` PKR, foreign keys indexed, schema changes only through numbered files in `supabase/migrations/`, Row Level Security enabled on every table.

## 1. Foundation (Module 1)

| Table                | Key columns                                                                                         | Notes                                                                |
| -------------------- | --------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| `settings`           | `key` (pk), `value` jsonb                                                                           | Shipping on/off and amount, store name, AI provider order and models |
| `audit_logs`         | `id`, `actor` (text, "admin"), `action`, `entity_type`, `entity_id`, `metadata` jsonb, `created_at` | Insert-only; never stores secrets                                    |
| `rate_limits`        | `key`, `window_start`, `count`                                                                      | Postgres rate limiting, including admin login attempts               |
| `customer_profiles`  | `user_id` (pk, references auth.users), `full_name`, `phone`                                         | Created for customers who sign up                                    |
| `customer_addresses` | `id`, `user_id`, `label`, `city`, `address`, `landmark`, `is_default`                               | Saved addresses                                                      |

## 2. Later modules (design)

**Catalog:** `categories`, `products`, `product_variants`, `product_images`, with public views `storefront_*` that exclude `supplier_cost`, `supplier_name`, `supplier_reference` and `fulfillment_notes`.

**Orders:**

- `customers`: contact record keyed by normalised phone, with notes.
- `orders`: order number, idempotency key, optional `user_id`, `customer_id`, status (nine values), delivery fields, `subtotal`, `shipping_fee_charged`, `total`, confirmation fields (`confirmation_status`, `confirmed_at`, `confirmation_note`, `call_attempts`), HHC reference (unique when set), courier, tracking, actual courier cost, return cost, other cost, cancel reason, UTM fields, `risk_flag`.
- `order_items`: snapshots of title, price, supplier cost, weight.
- `order_status_history`: from, to, note, time.

**Money and AI:** `expenses`, `ai_generations`, analytics views.

Not created: roles, permissions, `admin_profiles`, `order_verifications`, `webhook_events`, supplier tables, sync jobs, carts.

## 3. Row Level Security

| Data                         | Anonymous | Signed-in customer            | Server (service role) |
| ---------------------------- | --------- | ----------------------------- | --------------------- |
| `settings`                   | none      | none                          | full                  |
| `audit_logs`                 | none      | none                          | insert, read          |
| `rate_limits`                | none      | none                          | full                  |
| `customer_profiles`          | none      | own row: read, insert, update | full                  |
| `customer_addresses`         | none      | own rows: full                | full                  |
| Storefront views (later)     | read      | read                          | read                  |
| Orders and customers (later) | none      | own orders: read              | full                  |

The admin never uses a database login: the Next.js server checks the admin cookie and then uses the service-role key. Public store settings (shipping fee, store name) are exposed through a narrow view or server route, not by opening the table.

RLS tests run on a local Postgres with stand-in `anon`, `authenticated` and `service_role` roles and an `auth.uid()` stub, and check every row of the table above.
