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
