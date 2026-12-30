import {
  bundleDiscount,
  nextTier,
  NO_OFFERS,
  shippingFor,
  type Offers,
} from "./pricing";
export interface CartLine {
  variantId: string;
  quantity: number;
}

export const MAX_LINES = 20;
export const MAX_QTY = 10;
export const CART_KEY = "cart.v1";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const clamp = (n: number) => Math.min(MAX_QTY, Math.max(1, Math.floor(n)));

/** Reads whatever is in storage and returns only valid lines. */
export function parseCart(raw: string | null | undefined): CartLine[] {
  if (!raw) return [];
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(data)) return [];
  const merged = new Map<string, number>();
  for (const l of data) {
    if (!l || typeof l !== "object") continue;
    const { variantId, quantity } = l as Record<string, unknown>;
    if (
      typeof variantId !== "string" ||
      !UUID.test(variantId) ||
      typeof quantity !== "number" ||
      !Number.isFinite(quantity)
    )
      continue;
    merged.set(variantId, clamp((merged.get(variantId) ?? 0) + quantity));
  }
  return [...merged]
    .slice(0, MAX_LINES)
    .map(([variantId, quantity]) => ({ variantId, quantity }));
}

export function addLine(
  cart: CartLine[],
  variantId: string,
  quantity = 1,
): CartLine[] {
  const found = cart.find((l) => l.variantId === variantId);
  if (found)
    return cart.map((l) =>
      l === found ? { ...l, quantity: clamp(l.quantity + quantity) } : l,
    );
  if (cart.length >= MAX_LINES) return cart;
  return [...cart, { variantId, quantity: clamp(quantity) }];
}
export const setQuantity = (
  cart: CartLine[],
  variantId: string,
  quantity: number,
) =>
  cart.map((l) =>
    l.variantId === variantId ? { ...l, quantity: clamp(quantity) } : l,
  );
export const removeLine = (cart: CartLine[], variantId: string) =>
  cart.filter((l) => l.variantId !== variantId);
export const countItems = (cart: CartLine[]) =>
  cart.reduce((n, l) => n + l.quantity, 0);

export interface QuotedLine {
  variantId: string;
  productId: string;
  slug: string;
  title: string;
  variantLabel: string;
  unitPrice: number;
  quantity: number;
  available: boolean;
  image: { url: string; alt: string | null } | null;
}
export interface Quote {
  lines: QuotedLine[];
  subtotal: number;
  bundleDiscount: number;
  qty: number;
  delivery?: string | null;
  freeShippingThreshold: number;
  freeShippingRemaining: number | null;
  nextTier: { itemsToAdd: number; percent: number } | null;
  shippingFee: number;
  shippingEnabled: boolean;
  total: number;
}

/** Display totals. The database recalculates everything when the order is placed. */
export function priceQuote(
  lines: QuotedLine[],
  shippingEnabled: boolean,
  shippingAmount: number,
  offers: Offers = NO_OFFERS,
): Quote {
  const avail = lines.filter((l) => l.available);
  const subtotal = avail.reduce((s, l) => s + l.unitPrice * l.quantity, 0);
  const qty = avail.reduce((s, l) => s + l.quantity, 0);
  const bundle = bundleDiscount(subtotal, qty, offers.tiers);
  const base = subtotal - bundle;
  const shippingFee = shippingFor(
    base,
    shippingEnabled,
    shippingAmount,
    offers.freeShippingThreshold,
  );
  const freeAt = offers.freeShippingThreshold;
  return {
    lines,
    subtotal,
    bundleDiscount: bundle,
    qty,
    freeShippingThreshold: freeAt,
    freeShippingRemaining:
      shippingEnabled && freeAt > 0 && base > 0
        ? Math.max(0, freeAt - base)
        : null,
    nextTier: qty > 0 ? nextTier(qty, offers.tiers) : null,
    shippingFee,
    shippingEnabled,
    total: base + shippingFee,
  };
}
