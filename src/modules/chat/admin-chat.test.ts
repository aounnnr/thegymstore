import { describe, expect, it } from "vitest";
import { buildAdminPrompt } from "./admin-context";

describe("buildAdminPrompt", () => {
  const p = buildAdminPrompt({
    storeName: "TheGYMStore",
    shippingEnabled: false,
    shippingFee: 0,
    orderCounts: { pending_verification: 2, delivered: 5 },
    productCount: 7,
    categoryCount: 3,
    products: [
      { title: "Belt", slug: "belt", priceFrom: 9800, description: "" },
    ],
  });
  it("contains live aggregates and the workflow", () => {
    expect(p).toContain("7 products");
    expect(p).toContain("pending_verification: 2");
    expect(p).toContain("free shipping");
    expect(p).toMatch(/phones every customer/);
  });
  it("forbids personal data and invented features", () => {
    expect(p).toMatch(/Do not ask for or repeat customer phone/);
    expect(p).toMatch(/Never claim a planned feature exists/);
    expect(p).toMatch(/cannot change anything/);
  });
});
