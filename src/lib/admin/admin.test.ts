import { describe, it, expect, vi } from "vitest";
import { hashPassword, verifyPassword } from "./password";
import { createSessionToken, verifySessionToken } from "./session";
import { attemptLogin, LOGIN_MAX_ATTEMPTS, type LoginDeps } from "./login";
import { base32Decode, codeForStep, generateSecret, stepAt } from "./totp";

const SECRET = "x".repeat(40);

describe("password hashing", () => {
  const stored = hashPassword("correct horse battery");
  it("accepts the right password and rejects others", () => {
    expect(verifyPassword("correct horse battery", stored)).toBe(true);
    expect(verifyPassword("wrong", stored)).toBe(false);
    expect(verifyPassword("", stored)).toBe(false);
  });
  it("uses a random salt and avoids '$' (Next expands it in .env)", () => {
    const other = hashPassword("correct horse battery");
    expect(other).not.toBe(stored);
    expect(stored).not.toContain("$");
  });
  it("rejects missing or malformed stored hashes", () => {
    expect(verifyPassword("a", undefined)).toBe(false);
    expect(verifyPassword("a", "garbage")).toBe(false);
    expect(verifyPassword("a", "scrypt:1:1:1:xx:yy")).toBe(false);
  });
});

describe("session token", () => {
  const now = 1_800_000_000_000;
  it("verifies a fresh token", async () => {
    const t = await createSessionToken(SECRET, now, 60);
    expect(await verifySessionToken(t, SECRET, now + 1000)).toBe(true);
  });
  it("rejects an expired token", async () => {
    const t = await createSessionToken(SECRET, now, 60);
    expect(await verifySessionToken(t, SECRET, now + 61_000)).toBe(false);
  });
  it("rejects a token signed with another secret or tampered expiry", async () => {
    const t = await createSessionToken(SECRET, now, 60);
    expect(await verifySessionToken(t, "y".repeat(40), now)).toBe(false);
    const [v, , sig] = t.split(".");
    expect(
      await verifySessionToken(`${v}.${9_999_999_999}.${sig}`, SECRET, now),
    ).toBe(false);
  });
  it("rejects empty, malformed and weak-secret cases", async () => {
    expect(await verifySessionToken(undefined, SECRET)).toBe(false);
    expect(await verifySessionToken("a.b", SECRET)).toBe(false);
    expect(await verifySessionToken("v1.1.2", undefined)).toBe(false);
    const t = await createSessionToken("short", now, 60);
    expect(await verifySessionToken(t, "short", now)).toBe(false);
  });
});

describe("attemptLogin", () => {
  const hash = hashPassword("a long admin passphrase");
  function deps(over: Partial<LoginDeps> = {}): LoginDeps {
    let hits = 0;
    return {
      passwordHash: hash,
      rateLimit: async (_k, _w, max) => ++hits <= max,
      audit: vi.fn(async () => {}),
      ...over,
    };
  }
  it("succeeds with the right password", async () => {
    expect(
      await attemptLogin("a long admin passphrase", "1.1.1.1", deps()),
    ).toEqual({ ok: true });
  });
  it("fails with a wrong password and audits it", async () => {
    const d = deps();
    expect(await attemptLogin("nope", "1.1.1.1", d)).toEqual({
      ok: false,
      reason: "invalid",
    });
    expect(d.audit).toHaveBeenCalledWith("admin.login_failed", {
      ip: "1.1.1.1",
    });
  });
  it("locks out after too many attempts, even with the right password", async () => {
    const d = deps();
    for (let i = 0; i < LOGIN_MAX_ATTEMPTS; i++)
      await attemptLogin("nope", "2.2.2.2", d);
    expect(await attemptLogin("a long admin passphrase", "2.2.2.2", d)).toEqual(
      { ok: false, reason: "locked" },
    );
  });
  it("fails closed when the rate limiter is down", async () => {
    const d = deps({
      rateLimit: async () => {
        throw new Error("db down");
      },
    });
    expect(await attemptLogin("a long admin passphrase", "3.3.3.3", d)).toEqual(
      { ok: false, reason: "unavailable" },
    );
  });
  it("reports when no admin password is configured", async () => {
    expect(
      await attemptLogin(
        "anything",
        "4.4.4.4",
        deps({ passwordHash: undefined }),
      ),
    ).toEqual({ ok: false, reason: "not_configured" });
  });
  it("a failing audit log never blocks a correct login", async () => {
    const d = deps({
      audit: async () => {
        throw new Error("audit down");
      },
    });
    expect(await attemptLogin("a long admin passphrase", "5.5.5.5", d)).toEqual(
      { ok: true },
    );
  });
});

describe("attemptLogin with two-step code", () => {
  const hash = hashPassword("a long admin passphrase");
  const totpSecret = generateSecret();
  const good = () => codeForStep(base32Decode(totpSecret)!, stepAt(Date.now()));
  function deps(): LoginDeps {
    const hits = new Map<string, number>();
    return {
      passwordHash: hash,
      totpSecret,
      rateLimit: async (k, _w, max) => {
        const n = (hits.get(k) ?? 0) + 1;
        hits.set(k, n);
        return n <= max;
      },
      audit: vi.fn(async () => {}),
    };
  }
  it("needs the right password and a valid code", async () => {
    const pw = "a long admin passphrase";
    expect(await attemptLogin(pw, "3.3.3.3", deps(), good())).toEqual({
      ok: true,
    });
    expect(await attemptLogin(pw, "3.3.3.3", deps(), "")).toEqual({
      ok: false,
      reason: "invalid",
    });
    expect(await attemptLogin(pw, "3.3.3.3", deps(), "000000")).toEqual({
      ok: false,
      reason: "invalid",
    });
    expect(await attemptLogin("wrong", "3.3.3.3", deps(), good())).toEqual({
      ok: false,
      reason: "invalid",
    });
  });
  it("refuses to reuse a code that already worked", async () => {
    const d = deps();
    const code = good();
    expect(
      await attemptLogin("a long admin passphrase", "4.4.4.4", d, code),
    ).toEqual({ ok: true });
    expect(
      await attemptLogin("a long admin passphrase", "4.4.4.4", d, code),
    ).toEqual({ ok: false, reason: "invalid" });
  });
});
