import { describe, it, expect } from "vitest";
import { safeNext } from "@/lib/safe-redirect";
import {
  addressSchema,
  authErrorMessage,
  loginSchema,
  profileSchema,
  signupSchema,
} from "./schemas";

describe("safeNext", () => {
  it("allows paths on this site", () => {
    expect(safeNext("/checkout")).toBe("/checkout");
    expect(safeNext("/account/orders?x=1")).toBe("/account/orders?x=1");
  });
  it("blocks other sites, tricks and the admin area", () => {
    for (const bad of [
      "https://evil.com",
      "//evil.com",
      "/\\evil.com",
      "evil.com",
      "javascript:alert(1)",
      "/admin",
      "/admin/orders",
      "/a\nb",
      "x".repeat(300),
      "",
      null,
      undefined,
    ]) {
      expect(safeNext(bad as string | null | undefined)).toBe("/account");
    }
    expect(safeNext("//evil.com", "/")).toBe("/");
  });
});

describe("account schemas", () => {
  it("signup normalises email and enforces password rules", () => {
    expect(
      signupSchema.parse({
        consent: "on",
        name: "Ali Khan",
        email: " ALI@Example.COM ",
        password: "longenough1",
      }).email,
    ).toBe("ali@example.com");
    expect(
      signupSchema.safeParse({
        consent: "on",
        name: "A",
        email: "a@b.co",
        password: "longenough1",
      }).success,
    ).toBe(false);
    expect(
      signupSchema.safeParse({
        consent: "on",
        name: "Ali Khan",
        email: "nope",
        password: "longenough1",
      }).success,
    ).toBe(false);
    expect(
      signupSchema.safeParse({
        consent: "on",
        name: "Ali Khan",
        email: "a@b.co",
        password: "short",
      }).success,
    ).toBe(false);
    expect(
      signupSchema.safeParse({
        consent: "on",
        name: "Ali Khan",
        email: "a@b.co",
        password: "x".repeat(73),
      }).success,
    ).toBe(false);
  });
  it("login needs an email and a password", () => {
    expect(
      loginSchema.safeParse({ email: "a@b.co", password: "" }).success,
    ).toBe(false);
    expect(
      loginSchema.safeParse({ email: "a@b.co", password: "x" }).success,
    ).toBe(true);
  });
  it("profile phone is optional but must be a Pakistani mobile when given", () => {
    expect(
      profileSchema.parse({ full_name: "Ali Khan", phone: "" }).phone,
    ).toBeNull();
    expect(profileSchema.parse({ full_name: "Ali Khan" }).phone).toBeNull();
    expect(
      profileSchema.parse({ full_name: "Ali Khan", phone: "0300-1234567" })
        .phone,
    ).toBe("+923001234567");
    expect(
      profileSchema.safeParse({ full_name: "Ali Khan", phone: "123" }).success,
    ).toBe(false);
  });
  it("address needs city and a real address; default is a checkbox", () => {
    const a = addressSchema.parse({
      city: "Lahore",
      address: "House 1, Street 2",
      is_default: "on",
    });
    expect(a).toMatchObject({ label: null, landmark: null, is_default: true });
    expect(
      addressSchema.parse({ city: "Lahore", address: "House 1, Street 2" })
        .is_default,
    ).toBe(false);
    expect(
      addressSchema.safeParse({ city: "L", address: "House 1, Street 2" })
        .success,
    ).toBe(false);
    expect(
      addressSchema.safeParse({ city: "Lahore", address: "x" }).success,
    ).toBe(false);
  });
  it("auth error messages are friendly and do not leak details", () => {
    expect(authErrorMessage("User already registered", "signup")).toMatch(
      /already exists/,
    );
    expect(authErrorMessage("Invalid login credentials", "login")).toBe(
      "Incorrect email or password.",
    );
    expect(authErrorMessage("Email not confirmed", "login")).toMatch(/confirm/);
    expect(authErrorMessage("email rate limit exceeded", "signup")).toMatch(
      /Too many/,
    );
    expect(
      authErrorMessage("connect ECONNREFUSED 10.0.0.1:5432", "login"),
    ).toBe("Could not log you in. Please try again.");
  });
});
