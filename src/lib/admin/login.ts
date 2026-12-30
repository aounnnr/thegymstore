import { verifyPassword } from "./password";
import { verifyTotp } from "./totp";

export const LOGIN_WINDOW_SECONDS = 15 * 60;
export const LOGIN_MAX_ATTEMPTS = 5;
export const TOTP_REPLAY_WINDOW_SECONDS = 120;

export type LoginResult =
  | { ok: true }
  | {
      ok: false;
      reason: "invalid" | "locked" | "unavailable" | "not_configured";
    };

export interface LoginDeps {
  passwordHash: string | undefined;
  /** When set, a valid 6-digit authenticator code is required as well. */
  totpSecret?: string;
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
  code: string = "",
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

  const passwordOk = verifyPassword(password, deps.passwordHash);
  let ok = passwordOk;
  if (passwordOk && deps.totpSecret) {
    const step = verifyTotp(deps.totpSecret, code);
    ok = step !== null;
    if (ok) {
      // A code works once: reusing it (even within its 30 s window) is refused.
      try {
        const fresh = await deps.rateLimit(
          `admin-totp:${step}`,
          TOTP_REPLAY_WINDOW_SECONDS,
          1,
        );
        if (!fresh) ok = false;
      } catch {
        return { ok: false, reason: "unavailable" };
      }
    }
    if (!ok) await deps.audit("admin.login_2fa_failed", { ip }).catch(() => {});
  }
  await deps
    .audit(ok ? "admin.login" : "admin.login_failed", { ip })
    .catch(() => {});
  return ok ? { ok: true } : { ok: false, reason: "invalid" };
}
