import { describe, expect, it } from "vitest";
import {
  couponSchema,
  pageSchema,
  stockSchema,
  supplierSchema,
  reviewSchema,
} from "./schemas";

describe("couponSchema", () => {
  it("uppercases the code and accepts blanks as no limit", () => {
    const r = couponSchema.parse({
      code: " save10 ",
      kind: "percent",
      value: "10",
      min_subtotal: "",
      max_uses: "",
      expires_at: "",
    });
    expect(r).toMatchObject({
      code: "SAVE10",
      max_uses: null,
      expires_at: null,
    });
  });
  it("rejects bad codes, >100 percent and decimal fixed amounts", () => {
    const base = { kind: "percent", value: "10" };
    expect(couponSchema.safeParse({ ...base, code: "a b" }).success).toBe(
      false,
    );
    expect(
      couponSchema.safeParse({ code: "BIG", kind: "percent", value: "120" })
        .success,
    ).toBe(false);
    expect(
      couponSchema.safeParse({ code: "BIG", kind: "fixed", value: "10.5" })
        .success,
    ).toBe(false);
  });
});

describe("stockSchema", () => {
  it("treats blank as not tracked and rejects negatives", () => {
    expect(stockSchema.parse({ stock_quantity: "" }).stock_quantity).toBeNull();
    expect(stockSchema.parse({ stock_quantity: "0" }).stock_quantity).toBe(0);
    expect(stockSchema.safeParse({ stock_quantity: "-1" }).success).toBe(false);
    expect(stockSchema.safeParse({ stock_quantity: "1.5" }).success).toBe(
      false,
    );
  });
});

describe("other schemas", () => {
  it("validates slugs, supplier names and reviews", () => {
    expect(
      pageSchema.safeParse({ title: "About", slug: "About Us", body: "" })
        .success,
    ).toBe(false);
    expect(
      pageSchema.parse({ title: "About", slug: "About", body: "x" }).slug,
    ).toBe("about");
    expect(supplierSchema.safeParse({ name: "H" }).success).toBe(false);
    const id = "123e4567-e89b-42d3-a456-426614174000";
    expect(
      reviewSchema.safeParse({
        product_id: id,
        order_number: "gs-1001",
        phone: "x",
        rating: 5,
        body: "Great stuff",
      }).success,
    ).toBe(true);
    expect(
      reviewSchema.safeParse({
        product_id: id,
        order_number: "gs-1001",
        phone: "x",
        rating: 6,
        body: "Great stuff",
      }).success,
    ).toBe(false);
  });
});
