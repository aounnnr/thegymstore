import { describe, expect, it } from "vitest";
import { normalizePkPhone } from "./phone";

describe("non-Latin digits", () => {
  it("accepts Arabic-Indic and Persian digits", () => {
    expect(normalizePkPhone("٠٣٠٠١٢٣٤٥٦٧")).toBe("+923001234567");
    expect(normalizePkPhone("۰۳۰۰۱۲۳۴۵۶۷")).toBe("+923001234567");
  });
});
