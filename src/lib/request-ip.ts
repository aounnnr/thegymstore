import "server-only";
import { headers } from "next/headers";

/** Best-effort client address for rate limiting (Netlify sets x-nf-client-connection-ip). */
export async function clientIp(): Promise<string> {
  const h = await headers();
  return (
    h.get("x-nf-client-connection-ip") ??
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    "unknown"
  );
}
