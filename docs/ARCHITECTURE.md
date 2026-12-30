# Architecture

Status: **v0.2, updated 25 Dec 2026.** Only Module 1 (foundation) is being built; the rest is design.

## 1. Overview

One Next.js app (storefront + admin) and one Supabase project. No other servers.

```
Customer ──► Storefront (Next.js on Netlify) ──► Services ──► Supabase Postgres
Admin ─────► /admin (one password) ─────────────────┘             ▲
AI providers (Groq, OpenAI) ◄── AI service (server only) ─────────┘
```

## 2. Stack

| Area                       | Choice                                                 |
| -------------------------- | ------------------------------------------------------ |
| Framework                  | Next.js App Router, TypeScript                         |
| UI                         | Tailwind CSS, shadcn/ui                                |
| Data, customer auth, files | Supabase (Postgres, Auth, Storage)                     |
| Hosting                    | Netlify free plan from GitHub                          |
| Validation                 | Zod                                                    |
| Tests                      | Vitest, Playwright, SQL tests for RLS (local Postgres) |
| AI                         | Provider adapter: Groq first, OpenAI second            |

## 3. Folders

```
src/app/(storefront)/   public pages
src/app/admin/          admin pages, behind the admin session
src/modules/<area>/     service.ts, repository.ts, schemas.ts
src/lib/                supabase clients, admin-session, rate-limit, phone, money
supabase/migrations/    numbered SQL files (the only way the schema changes)
scripts/                hash-admin-password
tests/  docs/
```

Rule: pages call services, services call repositories, only repositories touch the database.

## 4. Two kinds of sign-in

- **Customers:** Supabase Auth (email + password, Google). Row Level Security lets a customer see only their own profile, addresses and orders.
- **Admin:** no Supabase user. A single password is checked against `ADMIN_PASSWORD_HASH` (scrypt). Success sets an HTTP-only, secure, SameSite cookie containing a signed, expiring token (HMAC with `SESSION_SECRET`). Login is rate-limited per IP and locks out after repeated failures. If `ADMIN_TOTP_SECRET` is set, a 6-digit authenticator code is also required (RFC 6238; each code works once). Every admin page and action verifies the cookie on the server (Next.js middleware plus a check in each action).
- Admin database access uses the **service-role key, server-side only**. Admin tables have RLS enabled with no policies for browser roles, so a leaked public key reads nothing.

## 5. Data security

- Public (anon) reads only go through views exposing public product columns. Supplier cost, supplier name, reference and fulfillment notes are never in them.
- Orders and customers are never readable by anon.
- The service-role key never reaches the browser.
- Audit log is insert-only.
- Rate limits use Postgres counters.

## 6. Checkout and confirmation (design)

Browser sends cart, customer details and an idempotency key. The server re-prices from the database, adds the shipping fee if on, and creates the order as `pending_verification` with a status-history row. The owner calls the customer and sets the outcome in the admin panel. A `VerificationChannel` interface is reserved so automated verification can be added later.

## 7. AI service (design)

```
for provider in configured order (Groq, then OpenAI):
   try; on quota / rate-limit / billing error → next provider
all failed → AiUnavailable { retryAfterMinutes }
```

Prompts hold product data or aggregated numbers only. Each call logs to `ai_generations` without prompt text. Analytics insights explain numbers computed by SQL; AI never computes them.

## 8. Margin and analytics

Pure, unit-tested function in `modules/margin` on costs copied to the order at order time. Dashboards read SQL aggregates.

## 9. SEO

Metadata API for titles and descriptions, Open Graph and Twitter tags, canonical URLs, `sitemap.xml`, `robots.txt`, JSON-LD Product data, `next/image`.

## 10. Deployment

GitHub → Netlify. Separate Supabase projects for development and production. Variable names are in `docs/INTEGRATIONS.md`; real values live only in local `.env` and Netlify. Migrations are applied by the owner in the SQL editor.

## 11. Testing

- Unit: pricing, shipping, phone normalisation, status transitions, margin, AI failover, admin session signing.
- RLS/SQL tests on local Postgres: anon reads nothing private, customers see only their own rows, admin tables closed to browser roles.
- Integration and end-to-end per module.

## 12. Risks

| Risk                            | Mitigation                                                    |
| ------------------------------- | ------------------------------------------------------------- |
| Fake COD orders                 | Owner's phone confirmation, rate limits, history flags        |
| Shared admin password leaks     | Long unique password, lockout, rotate by changing the setting |
| Supabase free project pauses    | Keep-alive, owner awareness (O-2)                             |
| Workspace cannot reach Supabase | SQL files plus local Postgres tests; the owner applies SQL    |
| AI outage or cost               | Failover, friendly message, spending limits                   |
