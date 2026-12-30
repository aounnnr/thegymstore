import "server-only";
import { z } from "zod";

const schema = z.object({
  SITE_URL: z.string().url().default("http://localhost:3000"),
  NEXT_PUBLIC_SUPABASE_URL: z.string().url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(10),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(10),
  ADMIN_PASSWORD_HASH: z.string().optional(),
  ADMIN_TOTP_SECRET: z.string().optional(),
  SESSION_SECRET: z.string().min(32).optional(),
});

let cached: z.infer<typeof schema> | undefined;

/** Read and validate server environment variables when first needed. */
export function env() {
  cached ??= schema.parse(process.env);
  return cached;
}
