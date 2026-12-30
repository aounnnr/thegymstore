import { describe, it, expect } from "vitest";
import {
  checkoutSchema,
  tidy,
  orderErrorMessage,
  trackSchema,
} from "./schemas";

const A = "11111111-1111-4111-8111-111111111111";
const base = {
  consent: "on",
  name: "Ali Khan",
  phone: "0300-1234567",
  city: "Lahore",
  address: "House 1, Street 2",
  idempotency_key: "abcdefgh1234",
  cart: JSON.stringify([{ variantId: A, quantity: 2 }]),
};

describe("checkoutSchema", () => {
  it("normalises the phone, parses the cart and fills optional fields", () => {
    const r = checkoutSchema.parse(base);
    expect(r.phone).toBe("+923001234567");
    expect(r.cart).toEqual([{ variantId: A, quantity: 2 }]);
    expect(r.landmark).toBe("");
  });
  it("gives readable errors", () => {
    const msg = (o: object) => {
      const r = checkoutSchema.safeParse({
        ...base,
        ...o,
      });
      return r.success ? null : r.error.issues[0].message;
    };
    expect(msg({ phone: "123" })).toMatch(/valid Pakistani/);
    expect(msg({ name: "A" })).toMatch(/full name/);
    expect(msg({ address: "x" })).toMatch(/address/);
    expect(msg({ cart: "[]" })).toMatch(/empty/);
    expect(msg({ cart: "garbage" })).toMatch(/empty/);
  });
});

describe("trackSchema and error messages", () => {
  it("normalises the tracking phone", () => {
    expect(
      trackSchema.parse({ order_number: " gs-1001 ", phone: "0300 1234567" })
        .phone,
    ).toBe("+923001234567");
    expect(
      trackSchema.parse({ order_number: "GS-1001", phone: "bad" }).phone,
    ).toBe("");
  });
  it("maps database errors and hides unknown ones", () => {
    expect(orderErrorMessage("item_unavailable")).toMatch(
      /no longer available/,
    );
    expect(orderErrorMessage("connection refused at 10.0.0.1")).toBe(
      "We could not place your order. Please try again.",
    );
  });
});

describe("checkout consent", () => {
  it("is required and is never pre-accepted", () => {
    const { consent: _c, ...rest } = base;
    void _c;
    const r = checkoutSchema.safeParse(rest);
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error.issues[0].message).toMatch(/tick the box/);
  });
});

describe("names with emoji and odd characters", () => {
  it("keeps emoji, strips invisible characters and collapses spaces", () => {
    expect(tidy("Ali \u200b Khan 💪\u0007")).toBe("Ali Khan 💪");
    expect(tidy("Zoë  Müller")).toBe("Zoë Müller");
    expect(tidy("علی خان")).toBe("علی خان");
  });
});
