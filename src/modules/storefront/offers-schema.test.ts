import { describe, expect, it } from "vitest";
import { offersSchema } from "./offers-schema";

const blank = Object.fromEntries(
  [
    "free_shipping_threshold",
    "delivery_days_min",
    "delivery_days_max",
    "t1_qty",
    "t1_pct",
    "t2_qty",
    "t2_pct",
    "t3_qty",
    "t3_pct",
  ].map((k) => [k, ""]),
);

describe("offersSchema", () => {
  it("everything blank means everything off", () => {
    expect(offersSchema.parse(blank)).toEqual({
      free_shipping_threshold: 0,
      delivery_days_min: 0,
      delivery_days_max: 0,
      bundle_tiers: [],
    });
  });
  it("builds tiers", () => {
    const r = offersSchema.parse({
      ...blank,
      free_shipping_threshold: "5000",
      t1_qty: "2",
      t1_pct: "5",
      t2_qty: "3",
      t2_pct: "10",
      delivery_days_min: "3",
      delivery_days_max: "5",
    });
    expect(r.bundle_tiers).toEqual([
      { min_qty: 2, percent: 5 },
      { min_qty: 3, percent: 10 },
    ]);
    expect(r.free_shipping_threshold).toBe(5000);
  });
  it("rejects half-filled, non-increasing and bad delivery windows", () => {
    expect(offersSchema.safeParse({ ...blank, t1_qty: "2" }).success).toBe(
      false,
    );
    expect(
      offersSchema.safeParse({
        ...blank,
        t1_qty: "3",
        t1_pct: "10",
        t2_qty: "2",
        t2_pct: "15",
      }).success,
    ).toBe(false);
    expect(
      offersSchema.safeParse({ ...blank, t1_qty: "1", t1_pct: "10" }).success,
    ).toBe(false);
    expect(
      offersSchema.safeParse({
        ...blank,
        delivery_days_min: "5",
        delivery_days_max: "3",
      }).success,
    ).toBe(false);
    expect(
      offersSchema.safeParse({ ...blank, delivery_days_max: "3" }).success,
    ).toBe(false);
    expect(
      offersSchema.safeParse({ ...blank, free_shipping_threshold: "-5" })
        .success,
    ).toBe(false);
    expect(offersSchema.safeParse({ ...blank, t1_pct: "x" }).success).toBe(
      false,
    );
  });
});
