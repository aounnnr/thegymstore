import { verifyPassword } from "./password";

export const LOGIN_WINDOW_SECONDS = 15 * 60;
export const LOGIN_MAX_ATTEMPTS = 5;

export type LoginResult =
  | { ok: true }
  | {
      ok: false;
      reason: "invalid" | "locked" | "unavailable" | "not_configured";
    };

export interface LoginDeps {
  passwordHash: string | undefined;
  /** Counts one attempt for this key; resolves true while within the limit. */
  rateLimit: (
    key: string,
    windowSeconds: number,
    max: number,
  ) => Promise<boolean>;
  audit: (action: string, metadata: Record<string, unknown>) => Promise<void>;
}

export async function attemptLogin(
  password: string,
  ip: string,
  deps: LoginDeps,
): Promise<LoginResult> {
  if (!deps.passwordHash) return { ok: false, reason: "not_configured" };

  let allowed: boolean;
  try {
    // Every attempt counts, successful or not, so guessing is capped per IP.
    allowed = await deps.rateLimit(
      `admin-login:${ip}`,
      LOGIN_WINDOW_SECONDS,
      LOGIN_MAX_ATTEMPTS,
    );
  } catch {
    return { ok: false, reason: "unavailable" }; // fail closed
  }
  if (!allowed) {
    await deps.audit("admin.login_locked", { ip }).catch(() => {});
    return { ok: false, reason: "locked" };
  }

  const ok = verifyPassword(password, deps.passwordHash);
  await deps
    .audit(ok ? "admin.login" : "admin.login_failed", { ip })
    .catch(() => {});
  return ok ? { ok: true } : { ok: false, reason: "invalid" };
}
