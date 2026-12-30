export interface AnalyticsOrder {
  status: string;
  city: string;
  phone: string;
  subtotal: number;
  discount: number;
  bundle?: number;
  total: number;
  coupon: string | null;
  utm_source: string | null;
}
export interface AnalyticsLine {
  title: string;
  quantity: number;
  unit_price: number;
  status: string;
}

const CONFIRMED = [
  "confirmed",
  "submitted_to_supplier",
  "dispatched",
  "delivered",
  "refused",
  "returned",
];
const FAILED = ["refused", "returned"];
const pct = (a: number, b: number) => (b > 0 ? (a / b) * 100 : null);
const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");

export function analyze(orders: AnalyticsOrder[], lines: AnalyticsLine[]) {
  const decided = orders.filter(
    (o) => o.status !== "pending_verification",
  ).length;
  const confirmed = orders.filter((o) => CONFIRMED.includes(o.status)).length;
  const delivered = orders.filter((o) => o.status === "delivered").length;
  const failed = orders.filter((o) => FAILED.includes(o.status)).length;
  const live = orders.filter(
    (o) => !["unverified", "cancelled"].includes(o.status),
  );
  const aov = live.length
    ? live.reduce((s, o) => s + o.total, 0) / live.length
    : null;

  const perPhone = new Map<string, number>();
  for (const o of orders)
    perPhone.set(o.phone, (perPhone.get(o.phone) ?? 0) + 1);
  const customers = perPhone.size;
  const repeat = [...perPhone.values()].filter((n) => n > 1).length;

  const group = <K extends string>(key: (o: AnalyticsOrder) => K, top = 8) => {
    const m = new Map<
      string,
      { name: string; orders: number; delivered: number; failed: number }
    >();
    for (const o of orders) {
      const k = key(o);
      const row = m.get(k) ?? { name: k, orders: 0, delivered: 0, failed: 0 };
      row.orders += 1;
      if (o.status === "delivered") row.delivered += 1;
      if (FAILED.includes(o.status)) row.failed += 1;
      m.set(k, row);
    }
    return [...m.values()].sort((a, b) => b.orders - a.orders).slice(0, top);
  };
  const cities = group((o) => {
    const c = norm(o.city);
    return (
      c ? c.replace(/\b\w/g, (x) => x.toUpperCase()) : "Unknown"
    ) as string;
  });
  const sources = group((o) => (o.utm_source?.trim() || "Direct") as string);

  const products = new Map<
    string,
    { title: string; units: number; revenue: number }
  >();
  for (const l of lines) {
    if (["unverified", "cancelled"].includes(l.status)) continue;
    const p = products.get(l.title) ?? { title: l.title, units: 0, revenue: 0 };
    p.units += l.quantity;
    p.revenue += l.quantity * l.unit_price;
    products.set(l.title, p);
  }

  const withCoupon = orders.filter((o) => o.coupon);
  return {
    total: orders.length,
    confirmationRate: pct(confirmed, decided),
    deliveryRate: pct(delivered, delivered + failed),
    failedRate: pct(failed, delivered + failed),
    aov,
    customers,
    repeatCustomers: repeat,
    repeatRate: pct(repeat, customers),
    cities,
    sources,
    products: [...products.values()]
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 8),
    couponOrders: withCoupon.length,
    couponDiscount: withCoupon.reduce(
      (s, o) => s + Math.max(0, o.discount - (o.bundle ?? 0)),
      0,
    ),
    bundleOrders: orders.filter((o) => (o.bundle ?? 0) > 0).length,
    bundleDiscount: orders.reduce((s, o) => s + (o.bundle ?? 0), 0),
  };
}
