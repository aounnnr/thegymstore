/**
 * Wraps a server action used with useActionState so a dropped connection becomes a
 * readable form error instead of an error screen. Real redirects pass through.
 */
export function withNetworkGuard<S extends { error?: string }>(
  action: (prev: S, fd: FormData) => Promise<S>,
): (prev: S, fd: FormData) => Promise<S> {
  return async (prev, fd) => {
    if (typeof navigator !== "undefined" && navigator.onLine === false)
      return {
        ...prev,
        error: "You are offline. Check your connection and try again.",
      };
    try {
      return await action(prev, fd);
    } catch (e) {
      const digest = (e as { digest?: unknown } | null)?.digest;
      if (typeof digest === "string" && digest.startsWith("NEXT_")) throw e;
      return {
        ...prev,
        error:
          "Could not reach the server. Check your connection and try again.",
      };
    }
  };
}
