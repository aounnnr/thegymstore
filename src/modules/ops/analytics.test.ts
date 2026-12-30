import { describe, expect, it } from "vitest";
import { analyze, type AnalyticsOrder } from "./analytics";

const o = (over: Partial<AnalyticsOrder>): AnalyticsOrder => ({
  status: "delivered",
  city: "Lahore",
  phone: "+923001111111",
  subtotal: 1000,
  discount: 0,
  total: 1000,
  coupon: null,
  utm_source: null,
  ...over,
});

describe("analyze", () => {
  it("handles no orders without dividing by zero", () => {
    const a = analyze([], []);
    expect(a).toMatchObject({
      total: 0,
      aov: null,
      deliveryRate: null,
      confirmationRate: null,
    });
  });
  it("computes rates, repeat customers, cities and coupons", () => {
    const a = analyze(
      [
        o({}),
        o({ phone: "+923002222222", status: "refused", city: " karachi " }),
        o({
          phone: "+923002222222",
          status: "pending_verification",
          city: "Karachi",
        }),
        o({
          phone: "+923003333333",
          status: "unverified",
          coupon: "X",
          discount: 100,
        }),
      ],
      [
        { title: "Shirt", quantity: 2, unit_price: 500, status: "delivered" },
        { title: "Shirt", quantity: 1, unit_price: 500, status: "cancelled" },
      ],
    );
    expect(a.deliveryRate).toBe(50);
    expect(a.confirmationRate).toBeCloseTo((2 / 3) * 100);
    expect(a.customers).toBe(3);
    expect(a.repeatCustomers).toBe(1);
    expect(a.cities.find((c) => c.name === "Karachi")).toMatchObject({
      orders: 2,
      failed: 1,
    });
    expect(a.products).toEqual([{ title: "Shirt", units: 2, revenue: 1000 }]);
    expect(a.couponOrders).toBe(1);
    expect(a.couponDiscount).toBe(100);
    expect(a.bundleOrders).toBe(0);
  });
});
