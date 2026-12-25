import "server-only";
import { createClient } from "@supabase/supabase-js";

/** Publishable-key client. It can only read the storefront_* views and public_settings. */
export function publicClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      auth: { persistSession: false, autoRefreshToken: false },
    },
  );
}
