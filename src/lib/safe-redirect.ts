/** Only allow redirects to a path on this site, never to another address. */
export function safeNext(
  next: string | null | undefined,
  fallback = "/account",
): string {
  if (!next || next.length > 200) return fallback;
  if (
    !next.startsWith("/") ||
    next.startsWith("//") ||
    next.includes("\\") ||
    /[\u0000-\u001f]/.test(next)
  )
    return fallback;
  if (next.startsWith("/admin")) return fallback;
  return next;
}
