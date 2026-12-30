import { describe, expect, it } from "vitest";
import { bundleDiscount, nextTier, parseTiers, shippingFor } from "./pricing";

const tiers = parseTiers([
  { min_qty: 3, percent: 10 },
  { min_qty: 2, percent: 5 },
]);

describe("pricing", () => {
  it("sorts and validates tiers", () => {
    expect(tiers.map((t) => t.min_qty)).toEqual([2, 3]);
    expect(parseTiers("x")).toEqual([]);
    expect(
      parseTiers([
        { min_qty: 1, percent: 5 },
        { min_qty: 2, percent: 90 },
        { min_qty: 2.5, percent: 5 },
      ]),
    ).toEqual([]);
  });
  it("picks the best reached tier", () => {
    expect(bundleDiscount(2000, 1, tiers)).toBe(0);
    expect(bundleDiscount(2000, 2, tiers)).toBe(100);
    expect(bundleDiscount(3000, 5, tiers)).toBe(300);
    expect(bundleDiscount(2000, 2, [])).toBe(0);
  });
  it("tells how many more items unlock the next tier", () => {
    expect(nextTier(1, tiers)).toEqual({ itemsToAdd: 1, percent: 5 });
    expect(nextTier(2, tiers)).toEqual({ itemsToAdd: 1, percent: 10 });
    expect(nextTier(3, tiers)).toBeNull();
  });
  it("waives shipping at the threshold only when enabled", () => {
    expect(shippingFor(1900, true, 250, 1900)).toBe(0);
    expect(shippingFor(1899, true, 250, 1900)).toBe(250);
    expect(shippingFor(5000, true, 250, 0)).toBe(250);
    expect(shippingFor(5000, false, 250, 0)).toBe(0);
    expect(shippingFor(0, true, 250, 0)).toBe(0);
  });
});
