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
- a positive control shows the service role can read, so the denials are meaningful.

Limit: this is a local stand-in, not Supabase itself. After running the SQL in Supabase, spot-check in the dashboard (Table Editor shows "RLS enabled" on every table).

## Unit tests (`src/**/*.test.ts`)

Admin password hashing, signed session tokens (expiry, tampering, wrong secret), and the login rules (lockout, fail-closed when the rate limiter is down, missing configuration).

## Manual check done for Module 1

Built app started locally: `/admin` redirects to the login page without a cookie or with a forged one, and opens with a valid signed cookie.

## Not yet tested

Login against a real Supabase project (this workspace cannot reach it), and the browser login form end to end. Playwright tests come with the storefront modules.
