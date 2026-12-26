import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

/** Client that acts as the signed-in customer (their cookies), so row level security applies. */
export async function customerClient() {
  const jar = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => jar.getAll(),
        setAll: (list) => {
          try {
            for (const { name, value, options } of list)
              jar.set(name, value, options);
          } catch {
            // Called from a page: cookies cannot be written there. The proxy refreshes them instead.
          }
        },
      },
    },
  );
}
