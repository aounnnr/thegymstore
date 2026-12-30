import { describe, expect, it } from "vitest";
import { parseBenefits } from "./helpers";
describe("parseBenefits", () => {
  it("cleans, dedupes and limits", () => {
    expect(parseBenefits("• Durable\n- durable\n\n  Easy to clean ")).toEqual([
      "Durable",
      "Easy to clean",
    ]);
    expect(parseBenefits("1\n2\n3\n4\n5\n6\n7")).toHaveLength(6);
    expect(parseBenefits("x".repeat(200))[0]).toHaveLength(120);
    expect(parseBenefits("")).toEqual([]);
  });
});
