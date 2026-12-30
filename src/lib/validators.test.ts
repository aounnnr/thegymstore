import { describe, expect, it } from "vitest";
import { address, email, fullName, password, phone } from "./validators";

describe("validators", () => {
  it("phone", () => {
    expect(phone("")).toMatch(/Enter/);
    expect(phone("0300 123")).toMatch(/Pakistani/);
    expect(phone("0300 1234567")).toBe("");
  });
  it("name accepts other scripts and emoji, rejects digits-only", () => {
    expect(fullName("A")).not.toBe("");
    expect(fullName("12345")).not.toBe("");
    expect(fullName("علی خان")).toBe("");
    expect(fullName("Ali 💪")).toBe("");
  });
  it("email, password, address", () => {
    expect(email("a@b")).not.toBe("");
    expect(email("a@b.pk")).toBe("");
    expect(password("1234567")).not.toBe("");
    expect(password("12345678")).toBe("");
    expect(address("House 1")).not.toBe("");
    expect(address("House 1, Street 2, DHA")).toBe("");
  });
});
