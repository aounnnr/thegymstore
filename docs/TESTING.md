# Testing

Run everything with `npm test`, plus `npm run lint`, `npm run typecheck` and `npm run build`.

## Database security tests (`tests/db`)

The migrations are applied to a local in-process Postgres (PGlite) with stand-ins for Supabase's `anon`, `authenticated` and `service_role` roles and `auth.uid()`. The tests check that:

- anonymous and signed-in browser roles cannot read or write settings, audit logs or rate limits;
- the public settings view exposes only four keys;
- the audit log cannot be updated or deleted, even by the service role;
- rate limiting allows the maximum and then blocks;
- customers see and change only their own profile and addresses;
- every table in `public` has Row Level Security on;
- (Module 2) catalog base tables are closed to browser roles; the storefront views show only published products, active categories and public columns, and no view exposes supplier, fulfilment, cost or weight columns; slugs, statuses and prices are validated; `published_at` is set on publish;
- a positive control shows the service role can read, so the denials are meaningful.

Limit: this is a local stand-in, not Supabase itself. After running the SQL in Supabase, spot-check in the dashboard (Table Editor shows "RLS enabled" on every table).

## Unit tests (`src/**/*.test.ts`)

Admin password hashing, signed session tokens (expiry, tampering, wrong secret), and the login rules (lockout, fail-closed when the rate limiter is down, missing configuration).

## Module 2 unit tests

AI failover (Groq then OpenAI, with rate limit, billing, auth, server error, timeout and unusable-output cases, retry-minute hint, no prompt text in the log) using a fake network; catalog helpers and form validation.

## Manual checks done

Module 2: the built storefront was run against a small fake Supabase server and checked with curl: home, product list, category page (indexable, own canonical), search page (noindex), product page (title, description, canonical, Open Graph image, JSON-LD, no supplier text), 404 for an unknown slug, `sitemap.xml`, `robots.txt`, and `/admin/products` still redirecting when signed out.

Module 1

Built app started locally: `/admin` redirects to the login page without a cookie or with a forged one, and opens with a valid signed cookie.

## Not yet tested

Login against a real Supabase project (this workspace cannot reach it), and the browser login form end to end. Playwright tests come with the storefront modules.
