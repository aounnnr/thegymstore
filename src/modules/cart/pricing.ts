export interface BundleTier {
  min_qty: number;
  percent: number;
}
export interface Offers {
  tiers: BundleTier[];
  freeShippingThreshold: number; // 0 = off
}
export const NO_OFFERS: Offers = { tiers: [], freeShippingThreshold: 0 };

/** Reads the stored tiers and keeps only valid ones, sorted by quantity. */
export function parseTiers(raw: unknown): BundleTier[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((t) => ({
      min_qty: Number((t as BundleTier)?.min_qty),
      percent: Number((t as BundleTier)?.percent),
    }))
    .filter(
      (t) =>
        Number.isInteger(t.min_qty) &&
        t.min_qty >= 2 &&
        t.min_qty <= 100 &&
        t.percent > 0 &&
        t.percent <= 50,
    )
    .sort((a, b) => a.min_qty - b.min_qty);
}

/** Mirrors create_order in the database. The database result is what is charged. */
export function bundleDiscount(
  subtotal: number,
  qty: number,
  tiers: BundleTier[],
): number {
  const pct = Math.max(
    0,
    ...tiers.filter((t) => t.min_qty <= qty).map((t) => t.percent),
  );
  return Math.round((subtotal * pct) / 100);
}

export function nextTier(
  qty: number,
  tiers: BundleTier[],
): { itemsToAdd: number; percent: number } | null {
  const t = tiers.find((x) => x.min_qty > qty);
  return t ? { itemsToAdd: t.min_qty - qty, percent: t.percent } : null;
}

export function shippingFor(
  base: number,
  enabled: boolean,
  amount: number,
  freeAt: number,
): number {
  if (!enabled || base <= 0) return 0;
  if (freeAt > 0 && base >= freeAt) return 0;
  return amount;
}
