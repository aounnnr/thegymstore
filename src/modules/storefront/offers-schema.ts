import { z } from "zod";

const whole = (label: string, min: number, max: number) =>
  z
    .string()
    .trim()
    .transform((v) => (v === "" ? 0 : Number(v)))
    .pipe(
      z
        .number({ message: `${label} must be a number.` })
        .int(`${label} must be a whole number.`)
        .min(min, `${label} must be at least ${min}.`)
        .max(max, `${label} must be at most ${max}.`),
    );

/** Free-shipping threshold, up to three bundle tiers and the delivery window (all optional, 0/blank = off). */
export const offersSchema = z
  .object({
    free_shipping_threshold: whole("Free shipping threshold", 0, 1_000_000),
    delivery_days_min: whole("Minimum delivery days", 0, 60),
    delivery_days_max: whole("Maximum delivery days", 0, 60),
    t1_qty: whole("Tier 1 quantity", 0, 100),
    t1_pct: whole("Tier 1 percent", 0, 50),
    t2_qty: whole("Tier 2 quantity", 0, 100),
    t2_pct: whole("Tier 2 percent", 0, 50),
    t3_qty: whole("Tier 3 quantity", 0, 100),
    t3_pct: whole("Tier 3 percent", 0, 50),
  })
  .transform((v, ctx) => {
    const tiers: { min_qty: number; percent: number }[] = [];
    for (const [q, p, n] of [
      [v.t1_qty, v.t1_pct, 1],
      [v.t2_qty, v.t2_pct, 2],
      [v.t3_qty, v.t3_pct, 3],
    ] as const) {
      if (!q && !p) continue;
      if (q < 2 || p < 1) {
        ctx.addIssue({
          code: "custom",
          message: `Tier ${n}: enter a quantity of 2 or more and a percent of 1 or more, or leave both empty.`,
        });
        continue;
      }
      tiers.push({ min_qty: q, percent: p });
    }
    for (let i = 1; i < tiers.length; i++) {
      if (
        tiers[i].min_qty <= tiers[i - 1].min_qty ||
        tiers[i].percent <= tiers[i - 1].percent
      )
        ctx.addIssue({
          code: "custom",
          message:
            "Each bundle tier needs a higher quantity and a higher percent than the one before.",
        });
    }
    if (v.delivery_days_min > 0 && v.delivery_days_max < v.delivery_days_min)
      ctx.addIssue({
        code: "custom",
        message: "Maximum delivery days cannot be less than the minimum.",
      });
    if (v.delivery_days_min === 0 && v.delivery_days_max > 0)
      ctx.addIssue({
        code: "custom",
        message: "Set the minimum delivery days too, or clear both.",
      });
    return {
      free_shipping_threshold: v.free_shipping_threshold,
      delivery_days_min: v.delivery_days_min,
      delivery_days_max: v.delivery_days_max,
      bundle_tiers: tiers,
    };
  });
