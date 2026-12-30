import { describe, expect, it } from "vitest";
import { displayPhone, formatPhoneInput, groupDigits } from "./format";

describe("chunking", () => {
  it("groups long digit strings", () => {
    expect(groupDigits("1234567890")).toBe("1234 5678 90");
    expect(groupDigits("12 34")).toBe("1234");
    expect(groupDigits("")).toBe("");
  });
  it("formats phone numbers while typing", () => {
    expect(formatPhoneInput("0300")).toBe("0300");
    expect(formatPhoneInput("03001234567")).toBe("0300 1234567");
    expect(formatPhoneInput("0300-1234567999")).toBe("0300 1234567");
    expect(formatPhoneInput("+923001234567")).toBe("+92 300 1234567");
    expect(formatPhoneInput("٠٣٠٠١٢٣")).toBe("0300 123");
  });
  it("displays stored numbers in local format", () => {
    expect(displayPhone("+923001234567")).toBe("0300 1234567");
    expect(displayPhone("weird")).toBe("weird");
    expect(displayPhone(null)).toBe("");
  });
});
