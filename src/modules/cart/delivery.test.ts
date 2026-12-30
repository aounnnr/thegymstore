import { describe, expect, it } from "vitest";
import { deliveryWindow } from "./delivery";

describe("deliveryWindow", () => {
  it("is hidden until configured", () => {
    expect(deliveryWindow(new Date(), 0, 0)).toBeNull();
    expect(deliveryWindow(new Date(), 5, 3)).toBeNull();
  });
  it("counts working days and skips Sunday", () => {
    // Fri 1 Jan 2027 noon PKT + 2 working days = Mon 4 Jan (Sunday skipped)
    const fri = new Date("2027-01-01T07:00:00Z");
    expect(deliveryWindow(fri, 2, 4)).toBe("Mon 4 Jan – Wed 6 Jan");
    expect(deliveryWindow(fri, 1, 1)).toBe("Sat 2 Jan");
  });
  it("uses the Pakistan calendar day, not the device's", () => {
    // 20:00 UTC on 31 Dec is already 1 Jan 01:00 in Pakistan
    expect(deliveryWindow(new Date("2026-12-31T20:00:00Z"), 1, 1)).toBe(
      "Sat 2 Jan",
    );
  });
});
