-- 0004_api_grants.sql
-- Newer Supabase projects do not give the API roles any rights on tables you create
-- in the SQL editor. Without these grants the server (service role) gets
-- "permission denied for table ..." even though the tables exist.
-- Run once in the Supabase SQL editor, after 0003_orders.sql.
--
-- Only the server role gets full access. Browser roles (anon, authenticated) stay
-- locked out of everything except what earlier files granted on purpose
-- (the public views and the customer's own rows).

grant usage on schema public to service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;

-- Tables, sequences and functions created by future migrations get the same rights.
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant all on sequences to service_role;
alter default privileges in schema public grant execute on functions to service_role;

-- Signed-in customers: only their own rows, enforced by the row level security
-- policies from 0001. Anonymous visitors get nothing here.
grant select, insert on public.customer_profiles to authenticated;
grant select, insert, update, delete on public.customer_addresses to authenticated;

notify pgrst, 'reload schema';
