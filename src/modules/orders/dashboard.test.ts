import { describe, expect, it } from "vitest";
import {
  change,
  dayKey,
  parseRange,
  periods,
  summarize,
  topProducts,
} from "./dashboard";

const now = new Date("2026-12-27T10:00:00Z"); // 15:00 in Karachi

describe("dashboard maths", () => {
  it("uses Pakistan calendar days", () => {
    expect(dayKey("2026-12-26T20:00:00Z")).toBe("2026-12-27"); // 01:00 next day in Karachi
  });
  it("builds periods of the right length, oldest first", () => {
    const p = periods("7d", now);
    expect(p.days).toHaveLength(7);
    expect(p.days[6]).toBe("2026-12-27");
    expect(p.previous[6]).toBe("2026-12-20");
    expect(periods("ytd", now).days).toHaveLength(361);
  });
  it("falls back to 30d for unknown ranges", () => {
    expect(parseRange("x")).toBe("30d");
    expect(parseRange("90d")).toBe("90d");
  });
  it("sums delivered revenue and counts orders; compares with previous period", () => {
    const s = summarize(
      [
        {
          created_at: "2026-12-27T06:00:00Z",
          total: 1000,
          status: "delivered",
        },
        { created_at: "2026-12-26T06:00:00Z", total: 500, status: "cancelled" },
        { created_at: "2026-12-20T06:00:00Z", total: 400, status: "delivered" }, // previous 7 days
      ],
      "7d",
      now,
    );
    expect(s.revenue).toBe(1000);
    expect(s.orders).toBe(2);
    expect(s.value.reduce((a, b) => a + b, 0)).toBe(1000); // cancelled excluded from value
    expect(s.revenueChange).toBe(150);
  });
  it("has no change figure when there is no earlier data", () => {
    expect(change(100, 0)).toBeNull();
  });
  it("ranks top products by revenue", () => {
    const t = topProducts([
      { title: "A", quantity: 1, unit_price: 100 },
      { title: "B", quantity: 3, unit_price: 100 },
      { title: "A", quantity: 1, unit_price: 100 },
    ]);
    expect(t[0]).toEqual({ title: "B", units: 3, revenue: 300 });
    expect(t[1].units).toBe(2);
  });
});
