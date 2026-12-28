// Pure maths for the admin dashboard. No database access here, so it can be tested.
export const RANGES = ["7d", "30d", "90d", "ytd"] as const;
export type Range = (typeof RANGES)[number];
export const RANGE_LABEL: Record<Range, string> = {
  "7d": "7D",
  "30d": "30D",
  "90d": "90D",
  ytd: "YTD",
};

export interface OrderLite {
  created_at: string;
  total: number;
  status: string;
}
export interface LineLite {
  title: string;
  quantity: number;
  unit_price: number;
}

const KARACHI_MS = 5 * 3600 * 1000;
/** Calendar day in Pakistan time, e.g. 2026-12-27. */
export const dayKey = (d: Date | string) =>
  new Date(new Date(d).getTime() + KARACHI_MS).toISOString().slice(0, 10);

const addDays = (key: string, n: number) =>
  new Date(new Date(`${key}T00:00:00Z`).getTime() + n * 86400000)
    .toISOString()
    .slice(0, 10);

export function parseRange(v: string | undefined): Range {
  return (RANGES as readonly string[]).includes(v ?? "") ? (v as Range) : "30d";
}

/** Day keys of the selected period (oldest first) and of the equal period before it. */
export function periods(range: Range, now: Date) {
  const today = dayKey(now);
  let length: number;
  if (range === "ytd") {
    const jan1 = `${today.slice(0, 4)}-01-01`;
    length =
      Math.round(
        (new Date(`${today}T00:00:00Z`).getTime() -
          new Date(`${jan1}T00:00:00Z`).getTime()) /
          86400000,
      ) + 1;
  } else length = range === "7d" ? 7 : range === "30d" ? 30 : 90;
  const days = Array.from({ length }, (_, i) =>
    addDays(today, i - (length - 1)),
  );
  const previous = Array.from({ length }, (_, i) =>
    addDays(days[0], i - length),
  );
  return { days, previous };
}

/** Orders that still count as business: not cancelled, refused, returned or never verified. */
export const COUNTED = (s: string) =>
  !["cancelled", "refused", "returned", "unverified"].includes(s);

function perDay(
  orders: OrderLite[],
  keys: string[],
  pick: (o: OrderLite) => number,
  filter: (o: OrderLite) => boolean,
) {
  const idx = new Map(keys.map((k, i) => [k, i]));
  const out = keys.map(() => 0);
  for (const o of orders) {
    const i = idx.get(dayKey(o.created_at));
    if (i !== undefined && filter(o)) out[i] += pick(o);
  }
  return out;
}

const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
/** Percent change versus the previous period, or null when there is nothing to compare. */
export const change = (now: number, before: number) =>
  before > 0 ? ((now - before) / before) * 100 : null;

export function summarize(orders: OrderLite[], range: Range, now: Date) {
  const { days, previous } = periods(range, now);
  const delivered = (o: OrderLite) => o.status === "delivered";
  const all = () => true;
  const value = perDay(
    orders,
    days,
    (o) => o.total,
    (o) => COUNTED(o.status),
  );
  const count = perDay(orders, days, () => 1, all);
  const deliveredSeries = perDay(orders, days, (o) => o.total, delivered);
  const prevDelivered = perDay(orders, previous, (o) => o.total, delivered);
  const prevCount = perDay(orders, previous, () => 1, all);
  const revenue = sum(deliveredSeries);
  return {
    days,
    value, // order value per day (counted orders)
    count, // orders per day
    deliveredSeries,
    revenue,
    revenueChange: change(revenue, sum(prevDelivered)),
    orders: sum(count),
    ordersChange: change(sum(count), sum(prevCount)),
  };
}

/** Top products by money, ignoring cancelled/refused/returned/unverified orders (filter before calling). */
export function topProducts(lines: LineLite[], limit = 4) {
  const m = new Map<
    string,
    { title: string; units: number; revenue: number }
  >();
  for (const l of lines) {
    const e = m.get(l.title) ?? { title: l.title, units: 0, revenue: 0 };
    e.units += l.quantity;
    e.revenue += l.quantity * l.unit_price;
    m.set(l.title, e);
  }
  return [...m.values()].sort((a, b) => b.revenue - a.revenue).slice(0, limit);
}

export const GROUPS: { label: string; statuses: string[]; color: string }[] = [
  { label: "Delivered", statuses: ["delivered"], color: "#21c45d" },
  { label: "Dispatched", statuses: ["dispatched"], color: "#59b9c5" },
  {
    label: "Submitted to Supplier (HHC)",
    statuses: ["submitted_to_supplier"],
    color: "#3b8f9b",
  },
  { label: "Confirmed", statuses: ["confirmed"], color: "#ee9800" },
  {
    label: "Pending Call",
    statuses: ["pending_verification", "unverified"],
    color: "#ee9800",
  },
  {
    label: "Cancelled, Refused & Returned",
    statuses: ["cancelled", "refused", "returned"],
    color: "#ff5451",
  },
];

export interface MarginOrder {
  status: string;
  created_at: string;
  subtotal: number;
  shipping_fee_charged: number;
  discount_amount?: number;
  actual_courier_cost: number | null;
  return_cost: number | null;
  other_cost: number | null;
  items: { quantity: number; unit_supplier_cost: number | null }[];
}

/**
 * Profit on finished orders in the period.
 * Delivered: items sold + shipping charged - supplier cost - courier - other costs.
 * Refused/returned: a loss of courier + return + other costs.
 * Unknown (null) costs count as 0, and the order is counted in `incomplete` so the owner knows to fill them in.
 */
export function marginSummary(orders: MarginOrder[]) {
  let revenue = 0;
  let cost = 0;
  let loss = 0;
  let delivered = 0;
  let incomplete = 0;
  for (const o of orders) {
    const extra =
      (o.actual_courier_cost ?? 0) + (o.return_cost ?? 0) + (o.other_cost ?? 0);
    if (o.status === "delivered") {
      delivered += 1;
      revenue += o.subtotal - (o.discount_amount ?? 0) + o.shipping_fee_charged;
      let supplier = 0;
      let missing = o.actual_courier_cost === null;
      for (const i of o.items) {
        if (i.unit_supplier_cost === null) missing = true;
        else supplier += i.quantity * i.unit_supplier_cost;
      }
      if (missing) incomplete += 1;
      cost += supplier + extra;
    } else if (o.status === "refused" || o.status === "returned") {
      loss += extra;
    }
  }
  const profit = revenue - cost;
  const net = profit - loss;
  return {
    delivered,
    revenue,
    profit,
    loss,
    net,
    marginPct: revenue > 0 ? (profit / revenue) * 100 : null,
    incomplete,
  };
}
