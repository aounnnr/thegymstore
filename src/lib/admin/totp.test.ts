import { describe, expect, it } from "vitest";
import {
  base32Decode,
  base32Encode,
  codeForStep,
  generateSecret,
  otpauthUrl,
  stepAt,
  verifyTotp,
} from "./totp";

// RFC 6238 test vector: secret "12345678901234567890", time 59 s -> 94287082 (8 digits), so 287082 in 6.
const RFC_SECRET = base32Encode(Buffer.from("12345678901234567890"));

describe("totp", () => {
  it("matches the RFC 6238 test vector", () => {
    expect(
      codeForStep(Buffer.from("12345678901234567890"), stepAt(59000)),
    ).toBe("287082");
  });
  it("round-trips base32", () => {
    const s = generateSecret();
    expect(base32Encode(base32Decode(s)!)).toBe(s);
    expect(base32Decode("not base32!")).toBeNull();
  });
  it("accepts the current code and one step of drift, returning the step", () => {
    const now = 1_700_000_000_000;
    const step = stepAt(now);
    const code = codeForStep(base32Decode(RFC_SECRET)!, step);
    expect(verifyTotp(RFC_SECRET, code, now)).toBe(step);
    expect(verifyTotp(RFC_SECRET, code, now + 30_000)).toBe(step);
    expect(verifyTotp(RFC_SECRET, code, now + 90_000)).toBeNull();
  });
  it("rejects wrong, short and non-numeric codes", () => {
    const now = 1_700_000_000_000;
    expect(verifyTotp(RFC_SECRET, "000000", now)).toBeNull();
    expect(verifyTotp(RFC_SECRET, "12345", now)).toBeNull();
    expect(verifyTotp(RFC_SECRET, "abcdef", now)).toBeNull();
  });
  it("builds an authenticator link", () => {
    expect(otpauthUrl("ABC")).toContain("secret=ABC");
  });
});
