# Decisions

Status: **v0.2, updated 25 Dec 2026 after the owner's latest answers.** Supersedes v0.1.

Each entry is **Decided** (owner said so), **Assumption** (safe, easy to change) or **Open** (needs an answer or a check).

## Stack and hosting

**D-01. Modular monolith: Next.js (App Router) + TypeScript + Tailwind + shadcn/ui + Supabase (Postgres, Auth, Storage).** Decided.

**D-02. Source on GitHub (`aounnnr/thegymstore`), hosted on Netlify free plan; the owner deploys.** Decided. Work happens on branches and pull requests; the owner merges to `main`. Vercel Hobby is non-commercial, so it is not used.

**D-03. No custom domain at the start.** Decided. Free Netlify subdomain until the owner buys one.

**D-04. English-only storefront, PKR currency, Cash on Delivery.** Decided.

**D-05. Supabase is the development database.** Decided. The owner created the project and keeps keys in a local `.env`. This workspace cannot reach Supabase (network allowlist), so migrations are plain SQL files in `supabase/migrations/` that the owner runs in the Supabase SQL editor, in order. They are tested here on a local Postgres. The Supabase-GitHub integration is not used.

## Customers and checkout

**D-06. Customers may check out as guests, or sign up and log in.** Decided. Accounts: email + password and Google login. Email confirmation and password reset need an email service and are **deferred** (see O-3). Guest orders are tied to the phone number; account orders to the account.

**D-07. Orders are verified by the owner calling the customer. No WhatsApp or email verification in this version.** Decided 25 Dec 2026, replacing the earlier WhatsApp reverse-flow design. Every order arrives as `pending_verification`. The owner calls, then marks it `confirmed`, `unverified` (no answer or denied) or `cancelled`. The order structure keeps a confirmation record (method, time, note, call attempts), so WhatsApp or email verification can be added later without a rebuild. All WhatsApp webhook, code and email-OTP parts are removed from the plan.

**D-08. Shipping fee is one admin setting: on/off plus an amount.** Decided. Shown as a separate "Shipping" line and added to the product total; off shows "Free shipping". No COD fee. Return charges and policies are defined by the owner later.

**D-09. Fake-order guards:** Pakistani phone format validation, rate limits on checkout and tracking, idempotency key, and a flag on orders whose phone or address has earlier unverified, refused or cancelled orders. Assumption.

## Suppliers

**D-10. HHC is fully manual. No API, sync, import or credentials.** Decided. Supplier fields are ordinary product fields; HHC reference, courier and tracking are typed by hand.

## Admin

**D-11. One admin password protects the whole dashboard. No roles, no individual admin accounts.** Decided. Anyone with the password has full access to products, orders, settings, analytics and AI. Stored as a hash in server settings (`ADMIN_PASSWORD_HASH`), with a signed session cookie, rate-limited login and lockout. Consequence the owner accepted: history says "admin", not a name, and a leaked password means full access. Changing the password means changing the server setting.

## Margin and analytics

**D-12. Profit is calculated from entered costs and counts delivered orders.** Decided. Costs are copied onto each order when placed. The exact formula is finalised once HHC's shipping charges are known.

**D-13. A Shopify-style analytics dashboard with AI-written insights.** Decided. Numbers come from SQL, never from AI. AI only explains them. Built after the core store works.

## AI

**D-14. AI is used for product titles, product meta descriptions, chatbots (customer + admin helper) and analytics insights.** Decided. Not for product descriptions, images, prices, categories, tags or marketing. The chatbot is built right after the prototype.

**D-15. Providers: Groq first, OpenAI second, automatic failover.** Decided 25 Dec 2026. The owner's first key is a **Groq** key (prefix `gsk_`, Llama models), not an xAI Grok key. If both fail, only the AI feature shows "Something went wrong, try again in X minutes". Model names are settings, not code. Keys live only in server environment variables. Groq's current limits and terms are unchecked (O-5).

**D-16. AI never publishes or acts alone.** Decided. Outputs are suggestions an admin saves. No customer personal data goes to providers.

## SEO

**D-17. On-site SEO is built in:** page titles and meta descriptions, Open Graph and Twitter cards, canonical URLs, sitemap, robots, product structured data, clean URLs, fast images. Backlinks cannot be created by code; the owner earns them through his own marketing, and no bought or spammy links are used. Decided.

## Process and data

**D-18. Documents are files in `docs/`, never database rows.** Decided.

**D-19. Rate limiting uses Postgres counters.** Assumption.

## Build order (updated 26 Dec 2026)

**D-20.** Module 3 builds the working order flow with guest checkout only (cart, checkout, call confirmation, tracking, admin orders). Customer accounts (email/password, Google, saved addresses, my orders) move to the next module. A visual design pass over the whole storefront follows right after, before the chatbot and analytics. Decided.

## Open items

| #   | Item                                                                                                                      | Needed before        |
| --- | ------------------------------------------------------------------------------------------------------------------------- | -------------------- |
| O-1 | HHC shipping and return charges.                                                                                          | Final margin formula |
| O-2 | Supabase free plan: commercial-use terms unchecked; free projects pause when idle.                                        | Go-live              |
| O-3 | Email service for signup confirmation, password reset (Gmail SMTP or Resend + domain). Gmail's daily limit is unverified. | Email features       |
| O-4 | Google login needs a Google Cloud OAuth client entered in Supabase.                                                       | Google login         |
| O-5 | Groq's current limits, pricing and terms.                                                                                 | AI module            |
| O-6 | Owner-set return policy and charges.                                                                                      | Policy pages         |
| O-7 | Rotate all development keys (they were shared in chat) before go-live.                                                    | Go-live              |

## Module 4 — Customer accounts (built)

- Email/password signup and login via Supabase Auth; optional Google login (button shown only when `NEXT_PUBLIC_GOOGLE_LOGIN_ENABLED=true`).
- Guest checkout still works. Logged-in customers get checkout prefilled from their profile/default address, and the order gets `user_id`.
- Guest orders are NEVER auto-linked to accounts by phone (phone is unverified, so anyone could claim another person's orders).
- Supabase "Confirm email" must be OFF for now (no email service yet). Password reset is deferred until an email service exists.
- No new SQL migration is needed; accounts use tables from 0001/0003/0004.
- Not verified against real Supabase Auth or Google (this workspace cannot reach them); DB/RLS rules are covered by `tests/db/accounts.test.ts`.

## Module 5 — Customer chatbot (built)

- Floating chat on every storefront page. Answers only from public catalog facts (titles, prices, categories, shipping setting) and fixed store rules; cannot see orders or customer data and cannot place orders. Customers are told never to type phone/address.
- Groq first, OpenAI second (same failover as other AI). If both fail the chat shows "Something went wrong. Please try again in X minutes".
- Limits: 20 messages per 10 minutes per visitor address, 600 per hour for the whole store; fails closed if the counter is unreadable. Messages capped at 500 chars, last 8 turns kept.
- Logged in `ai_generations` as feature `customer_chat` (no message text stored). Conversations are not saved. No SQL needed.
- Not tested against real Groq/OpenAI from this workspace; answer quality must be checked by the owner.

## Module 6 — Admin AI helper (built)

- Round chat button on every admin page. Admin only (login required, same session check as the panel).
- It is told live totals only: product and category counts, orders per status, shipping setting, public product titles and prices. It never receives customer names, phones, addresses, order details or supplier costs.
- It explains the panel and order workflow and suggests product titles and meta descriptions. It cannot change anything; suggestions are applied by the owner.
- Same AI failover as everything else (Groq models in order, then OpenAI). Limit: 60 AI requests per hour in total for the admin (shared with the product title suggestion button), fails closed. Logged as feature `admin_chat` without message text. No SQL needed.
- Not tested against real Groq/OpenAI from this workspace.

## Module 7 — Finishing touches

- **Category photos**: optional photo per category, uploaded in Admin → Categories (JPG/PNG/WebP, max 4 MB) and shown on the home page tiles. Needs migration `0005_category_images.sql`. Without a photo the tile falls back to a stock design photo or an icon.
- **SEO (on-site only)**: metadataBase from `SITE_URL`, default Open Graph/Twitter card, Organization + WebSite JSON-LD on home, BreadcrumbList on products, `robots.txt` blocks admin/account/checkout/cart/api.
- **Profit & Margin** (dashboard): delivered orders = items + shipping charged − supplier cost − courier/other costs; refused/returned = loss of courier + return + other costs. Orders with missing costs are counted and warned about, never guessed.
- **AI Insights** (dashboard): admin-only, rate-limited with the shared `ai:admin` bucket, sends totals only (no customer data); text is never saved or auto-applied.

## Modules 9–16 — remaining admin modules (migration `0006_admin_modules.sql`)

- **Settings**: store name, shipping fee; read-only AI key/model status (values never shown).
- **Customers**: one record per phone; order counts, delivered spend, failed (refused/returned) count flags risk; private notes.
- **Suppliers**: private supplier list (e.g. HHC), products can be linked; never shown on the public store.
- **Inventory**: optional manual stock count and low-stock threshold per variant, plus the Available switch. Orders do **not** auto-change stock (supplier stock is not visible to us), so counts are the owner's own.
- **Discounts & Coupons**: percent or fixed (whole PKR) off the items subtotal, optional minimum, max uses, expiry. Validated again inside `create_order` (same transaction as the order); an invalid code fails the whole order rather than silently ignoring it. Discount and code are stored on the order; profit and margin subtract the discount.
- **Reviews**: only customers with a _delivered_ order containing the product (order number + phone) can submit; one per order and product; hidden until the owner approves; first name only; product rich result only when real approved reviews exist. No invented reviews.
- **Content Management**: announcement bar and info pages (`/pages/slug`) written by the owner; nothing pre-filled, so no return/shipping policy is claimed until written.
- **Analytics & Reports**: confirmation rate, delivery success, average order value, repeat customers, cities, traffic sources, products, coupon use — all from real orders.

## Polish, compliance and trust pass (migration `0007_privacy_and_business.sql`)

- **Campaign (utm) attribution is opt-in**: nothing is saved until the visitor accepts; "Essential only" and "Accept all" look identical. Declining deletes any saved tags.
- **Consent box** (terms, privacy, age 18+/guardian) is required and never pre-ticked at checkout and sign-up; enforced in the server schemas.
- **Refund policy is never invented**: the page shows the owner's text from Content Management, or says it is not published yet.
- **Data deletion** anonymises instead of deleting order rows (amounts and items are kept for accounting); blocked while an order is active; also deletes the Supabase sign-in account. Identity is confirmed by phone call, consistent with order verification.
- **Saved items (heart)** live in the browser only; nothing is sent to the server until the visitor opens the page.
- **Copy**: unsupported claims ("premium", "commercial gyms", "our warehouse", "zero risk") removed. See `docs/COMPLIANCE.md`.
