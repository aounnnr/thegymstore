import { describe, expect, it } from "vitest";
import { settingsSchema } from "./settings-schema";

describe("settingsSchema", () => {
  it("accepts valid input", () => {
    expect(
      settingsSchema.safeParse({
        store_name: " The Gym Store ",
        shipping_fee_enabled: true,
        shipping_fee_amount: "250",
      }),
    ).toMatchObject({
      success: true,
      data: { store_name: "The Gym Store", shipping_fee_amount: 250 },
    });
  });
  it("rejects negative, decimal and empty values", () => {
    const base = { store_name: "X", shipping_fee_enabled: false };
    expect(
      settingsSchema.safeParse({ ...base, shipping_fee_amount: -1 }).success,
    ).toBe(false);
    expect(
      settingsSchema.safeParse({ ...base, shipping_fee_amount: 1.5 }).success,
    ).toBe(false);
    expect(
      settingsSchema.safeParse({
        ...base,
        store_name: " ",
        shipping_fee_amount: 0,
      }).success,
    ).toBe(false);
  });
});

describe("business details", () => {
  const base = {
    store_name: "X",
    shipping_fee_enabled: false,
    shipping_fee_amount: 0,
  };
  it("are optional but validated", () => {
    expect(settingsSchema.safeParse(base).success).toBe(true);
    expect(
      settingsSchema.safeParse({ ...base, business_email: "nope" }).success,
    ).toBe(false);
    expect(
      settingsSchema.safeParse({ ...base, business_phone: "abc" }).success,
    ).toBe(false);
    expect(
      settingsSchema.safeParse({
        ...base,
        business_email: "a@b.pk",
        business_phone: "+92 300 1234567",
      }).success,
    ).toBe(true);
  });
});
