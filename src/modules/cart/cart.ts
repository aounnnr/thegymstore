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
  shippingFee: number;
  shippingEnabled: boolean;
  total: number;
}

/** Display totals. The database recalculates everything when the order is placed. */
export function priceQuote(
  lines: QuotedLine[],
  shippingEnabled: boolean,
  shippingAmount: number,
): Quote {
  const subtotal = lines
    .filter((l) => l.available)
    .reduce((s, l) => s + l.unitPrice * l.quantity, 0);
  const shippingFee = shippingEnabled && subtotal > 0 ? shippingAmount : 0;
  return {
    lines,
    subtotal,
    shippingFee,
    shippingEnabled,
    total: subtotal + shippingFee,
  };
}
