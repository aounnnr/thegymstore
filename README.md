# TheGYMStore

Custom dropshipping store for Pakistan: Next.js, TypeScript, Tailwind, Supabase. Supplier work (HHC) and order confirmation (by phone) are manual. See `docs/` for the plan:

- `docs/DECISIONS.md` what was decided and what is still open
- `docs/PRD.md` requirements
- `docs/ARCHITECTURE.md`, `docs/DATABASE.md`, `docs/INTEGRATIONS.md`
- `docs/TESTING.md` how it is tested
- `docs/PROJECT_BRIEF.md` the original project brief

## Run locally

```bash
npm install
cp .env.example .env        # then fill in the values (never commit .env)
npm run admin:hash          # prints ADMIN_PASSWORD_HASH and SESSION_SECRET for .env
npm run dev                 # http://localhost:3000, admin at /admin
```

## Database

Open your Supabase project, go to SQL Editor, and run each file in `supabase/migrations/` in numeric order, once. Currently: `0001_foundation.sql`, `0002_catalog.sql`, then `0003_orders.sql`, then `0004_api_grants.sql` (gives the server permission on the tables; without it you see "permission denied for table"). Never edit a file that has already run; changes come as a new numbered file.

## Checks

```bash
npm test          # database security tests + unit tests
npm run lint
npm run typecheck
npm run build
```

## Deploy (Netlify)

Connect this repo in Netlify and add the same variable names from `.env.example` in Netlify's environment settings, using production values. Never put real keys in the repo.
