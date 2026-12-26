import { describe, it, expect } from "vitest";
import {
  addLine,
  countItems,
  parseCart,
  priceQuote,
  removeLine,
  setQuantity,
  MAX_LINES,
  type QuotedLine,
} from "./cart";
import { normalizePkPhone } from "@/lib/phone";

const A = "11111111-1111-4111-8111-111111111111";
const B = "22222222-2222-4222-8222-222222222222";

describe("cart", () => {
  it("adds, merges, caps at 10 and removes", () => {
    let c = addLine([], A, 2);
    c = addLine(c, A, 3);
    expect(c).toEqual([{ variantId: A, quantity: 5 }]);
    expect(addLine(c, A, 50)[0].quantity).toBe(10);
    c = addLine(c, B);
    expect(countItems(c)).toBe(6);
    expect(removeLine(c, A)).toEqual([{ variantId: B, quantity: 1 }]);
    expect(setQuantity(c, B, 0)[1].quantity).toBe(1);
    expect(setQuantity(c, B, 99)[1].quantity).toBe(10);
  });
  it("limits the number of lines", () => {
    let c = [] as ReturnType<typeof addLine>;
    for (let i = 0; i < MAX_LINES + 5; i++)
      c = addLine(c, `00000000-0000-4000-8000-${String(i).padStart(12, "0")}`);
    expect(c).toHaveLength(MAX_LINES);
  });
  it("ignores garbage in storage", () => {
    expect(parseCart(null)).toEqual([]);
    expect(parseCart("not json")).toEqual([]);
    expect(parseCart('{"a":1}')).toEqual([]);
    expect(
      parseCart(
        JSON.stringify([
          { variantId: "x", quantity: 1 },
          { variantId: A, quantity: "2" },
          null,
          5,
        ]),
      ),
    ).toEqual([]);
    expect(
      parseCart(
        JSON.stringify([
          { variantId: A, quantity: 3 },
          { variantId: A, quantity: 20 },
        ]),
      ),
    ).toEqual([{ variantId: A, quantity: 10 }]);
  });
});

describe("priceQuote", () => {
  const line = (over: Partial<QuotedLine>): QuotedLine => ({
    variantId: A,
    productId: "p",
    slug: "s",
    title: "T",
    variantLabel: "",
    unitPrice: 1500,
    quantity: 2,
    available: true,
    image: null,
    ...over,
  });
  it("sums available lines and adds shipping as a separate amount", () => {
    const q = priceQuote(
      [line({}), line({ variantId: B, unitPrice: 500, quantity: 1 })],
      true,
      250,
    );
    expect([q.subtotal, q.shippingFee, q.total]).toEqual([3500, 250, 3750]);
  });
  it("shows no shipping when it is off, and ignores unavailable lines", () => {
    const q = priceQuote(
      [line({}), line({ variantId: B, available: false })],
      false,
      250,
    );
    expect([q.subtotal, q.shippingFee, q.total]).toEqual([3000, 0, 3000]);
  });
  it("charges no shipping on an empty basket", () => {
    expect(priceQuote([line({ available: false })], true, 250).total).toBe(0);
  });
});

describe("normalizePkPhone", () => {
  it("accepts common Pakistani formats", () => {
    for (const x of [
      "0300-1234567",
      "0300 1234567",
      "+92 300 1234567",
      "923001234567",
      "3001234567",
      "0092 300 1234567",
      "(0300) 123 4567",
    ]) {
      expect(normalizePkPhone(x)).toBe("+923001234567");
    }
  });
  it("rejects anything else", () => {
    for (const x of [
      "",
      "123",
      "0200-1234567",
      "+1 202 555 0100",
      "030012345678",
      "abcdefghijk",
      "+92 42 1234567",
    ]) {
      expect(normalizePkPhone(x)).toBeNull();
    }
  });
});
