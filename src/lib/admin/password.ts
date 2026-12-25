import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

// Format: scrypt:N:r:p:<salt b64url>:<hash b64url>
// No "$" characters, because Next.js expands "$VAR" inside .env files.
const N = 16384;
const R = 8;
const P = 1;
const KEYLEN = 64;

export function hashPassword(password: string): string {
  const salt = randomBytes(16);
  const hash = scryptSync(password, salt, KEYLEN, { N, r: R, p: P });
  return [
    "scrypt",
    N,
    R,
    P,
    salt.toString("base64url"),
    hash.toString("base64url"),
  ].join(":");
}

export function verifyPassword(
  password: string,
  stored: string | undefined,
): boolean {
  if (!stored) return false;
  const parts = stored.split(":");
  if (parts.length !== 6 || parts[0] !== "scrypt") return false;
  const [, n, r, p, salt, hash] = parts;
  try {
    const expected = Buffer.from(hash, "base64url");
    const actual = scryptSync(
      password,
      Buffer.from(salt, "base64url"),
      expected.length,
      {
        N: Number(n),
        r: Number(r),
        p: Number(p),
      },
    );
    return (
      actual.length === expected.length && timingSafeEqual(actual, expected)
    );
  } catch {
    return false;
  }
}
