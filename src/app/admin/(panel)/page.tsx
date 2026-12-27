import Link from "next/link";
import { SalesChart, Sparkline } from "@/components/admin/charts";
import { InsightsPanel } from "@/components/admin/insights-panel";
import { StatusPill } from "@/components/admin/status-pill";
import { Icon } from "@/components/store/icon";
import { requireAdmin } from "@/lib/admin/auth";
import { insightsAction } from "./ai-actions";
import { formatPkr } from "@/modules/catalog/helpers";
import {
  countByStatus,
  countCatalog,
  dashboardData,
  listOrders,
  marginData,
  STATUS_LABEL,
} from "@/modules/orders/admin-repository";
import {
  GROUPS,
  RANGES,
  marginSummary,
  RANGE_LABEL,
  parseRange,
  summarize,
  topProducts,
} from "@/modules/orders/dashboard";

function Delta({ value }: { value: number | null }) {
  if (value === null) return null;
  const up = value >= 0;
  return (
    <span
      className={`mono inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-bold ${up ? "bg-[#003915] text-[#6bff8f]" : "bg-[#68000a] text-[#ffdad7]"}`}
    >
      <Icon name={up ? "trending_up" : "trending_down"} size={14} />
      {up ? "+" : ""}
      {value.toFixed(1)}%
    </span>
  );
}

function Stat({
  title,
  sub,
  value,
  big,
  icon,
  iconTone,
  pill,
  spark,
  href,
}: {
  title: string;
  sub: string;
  value: string | number;
  big?: boolean;
  icon: string;
  iconTone: string;
  pill?: React.ReactNode;
  spark?: React.ReactNode;
  href: string;
}) {
  return (
    <Link
      href={href}
      className="card flex flex-col gap-4 transition-colors hover:border-[var(--a-line2)]"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-semibold">{title}</p>
          <p className="text-xs text-[var(--a-muted)]">{sub}</p>
        </div>
        <span
          className="flex h-10 w-10 items-center justify-center rounded-lg"
          style={{ background: `${iconTone}22`, color: iconTone }}
        >
          <Icon name={icon} size={20} />
        </span>
      </div>
      <div className="flex items-end justify-between gap-2">
        <div className="space-y-2">
          <p
            className={`font-[Mulish] font-bold tabular-nums ${big ? "text-2xl" : "text-3xl"}`}
          >
            {value}
          </p>
          {pill}
        </div>
        {spark}
      </div>
    </Link>
  );
}

const when = (s: string) =>
  new Date(s).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Karachi",
  });
const whenTime = (s: string) =>
  new Date(s).toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Karachi",
  });

export default async function AdminHome({
  searchParams,
}: {
  searchParams: Promise<{ range?: string }>;
}) {
  await requireAdmin();
  const range = parseRange((await searchParams).range);
  let counts: Record<string, number> | null = null;
  let detail = "";
  try {
    counts = await countByStatus();
  } catch (e) {
    detail = e instanceof Error ? e.message : "";
  }
  if (counts === null)
    return (
      <p role="alert" className="text-[var(--a-error)]">
        Could not load order counts. Check the database connection.
        {detail && (
          <span className="mt-1 block text-sm text-[var(--a-muted)]">
            Details: {detail}
          </span>
        )}
      </p>
    );
  const [catalog, data, recent, marginRows] = await Promise.all([
    countCatalog().catch(() => null),
    dashboardData(range).catch(() => null),
    listOrders({}).catch(() => []),
    marginData(range).catch(() => null),
  ]);
  const margin = marginRows ? marginSummary(marginRows) : null;
  const s = data ? summarize(data.orders, range, new Date()) : null;
  const top = data ? topProducts(data.lines) : [];
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const n = (k: string) => counts[k] ?? 0;
  const delivered = recent.filter((o) => o.status === "delivered").slice(0, 4);
  const days = s?.days.length ?? 0;
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[var(--a-muted)]">
          Figures are calculated from your real orders.
        </p>
        <div className="flex items-center gap-3">
          <div className="flex rounded-lg border border-[var(--a-line)] bg-[var(--a-card)] p-1 text-xs font-bold">
            {RANGES.map((r) => (
              <Link
                key={r}
                href={`/admin?range=${r}`}
                className={`rounded-md px-3 py-1.5 ${r === range ? "bg-[var(--a-elev)] text-white" : "text-[var(--a-muted)] hover:text-white"}`}
              >
                {RANGE_LABEL[r]}
              </Link>
            ))}
          </div>
          <a
            href="/admin/export"
            className="inline-flex items-center gap-2 rounded-lg border border-[var(--a-line2)] bg-[var(--a-card)] px-4 py-2 text-sm font-bold hover:border-white"
          >
            <Icon name="download" size={18} />
            Export Report
          </a>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        <Stat
          title="Total Revenue (PKR)"
          sub={`Delivered orders, vs. previous ${days} days`}
          value={s ? formatPkr(s.revenue) : "-"}
          big
          icon="payments"
          iconTone="#e31837"
          href="/admin/orders?status=delivered"
          pill={<Delta value={s?.revenueChange ?? null} />}
          spark={s && <Sparkline values={s.deliveredSeries} color="#21c45d" />}
        />
        <Stat
          title="Total Orders"
          sub="100% Cash on Delivery"
          value={s ? s.orders : "-"}
          icon="shopping_bag"
          iconTone="#a1a1aa"
          href="/admin/orders"
          pill={<Delta value={s?.ordersChange ?? null} />}
          spark={s && <Sparkline values={s.count} color="#21c45d" />}
        />
        <Stat
          title="Total Products"
          sub={catalog ? `Across ${catalog.categories} categories` : "Catalog"}
          value={catalog ? catalog.products : "-"}
          icon="inventory_2"
          iconTone="#a1a1aa"
          href="/admin/products"
        />
        <Stat
          title="Total Customers"
          sub="Unique phone numbers that ordered"
          value={data ? data.customers : "-"}
          icon="group"
          iconTone="#a1a1aa"
          href="/admin/orders"
        />
        <Stat
          title="Pending Orders"
          sub="Confirmed, waiting for HHC submission"
          value={n("confirmed")}
          icon="assignment"
          iconTone="#ee9800"
          href="/admin/orders?status=confirmed"
          pill={
            n("pending_verification") > 0 ? (
              <span className="inline-flex items-center gap-1 rounded-md bg-[#472a00] px-2 py-1 text-xs font-bold text-[#ffddb8]">
                <Icon name="call" size={14} />
                {n("pending_verification")} awaiting call
              </span>
            ) : null
          }
        />
        <Stat
          title="Cancelled & Returned"
          sub="Orders that did not complete"
          value={n("cancelled") + n("refused") + n("returned")}
          icon="warning"
          iconTone="#ff5451"
          href="/admin/orders?status=cancelled"
          pill={
            n("refused") > 0 ? (
              <span className="inline-flex items-center gap-1 rounded-md bg-[#68000a] px-2 py-1 text-xs font-bold text-[#ffdad7]">
                {n("refused")} refused
              </span>
            ) : null
          }
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <section className="card xl:col-span-2">
          <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-xl font-bold">Sales Performance</h2>
              <p className="text-xs text-[var(--a-muted)]">
                Order value (PKR) and order volume over the selected period
              </p>
            </div>
            <div className="flex gap-2 text-xs font-bold">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--a-line2)] bg-[var(--a-elev)] px-3 py-1">
                <span className="h-2 w-2 rounded-full bg-[#e31837]" />
                Order value (PKR)
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--a-line2)] bg-[var(--a-elev)] px-3 py-1">
                <span className="h-2 w-2 rounded-full bg-[#59b9c5]" />
                Orders
              </span>
            </div>
          </div>
          {s ? (
            <SalesChart days={s.days} value={s.value} count={s.count} />
          ) : (
            <p className="text-[var(--a-error)]">Could not load sales data.</p>
          )}
        </section>
        <section className="card">
          <h2 className="text-xl font-bold">Order Status Breakdown</h2>
          <p className="mb-5 text-xs text-[var(--a-muted)]">
            {total} total orders across fulfilment stages
          </p>
          <ul className="space-y-3">
            {GROUPS.map((g) => {
              const c = g.statuses.reduce((a, k) => a + n(k), 0);
              const pct = total ? (c / total) * 100 : 0;
              return (
                <li key={g.label}>
                  <Link
                    href={`/admin/orders?status=${g.statuses[0]}`}
                    className="block"
                  >
                    <div className="mb-1 flex justify-between gap-2 text-sm">
                      <span>{g.label}</span>
                      <span className="mono shrink-0 text-xs text-[var(--a-muted)]">
                        {c} ({pct.toFixed(1)}%)
                      </span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-[var(--a-elev)]">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${pct}%`, background: g.color }}
                      />
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      </div>

      <section className="card">
        <h2 className="text-xl font-bold">Profit &amp; Margin</h2>
        <p className="mb-4 text-xs text-[var(--a-muted)]">
          Delivered orders in the selected period: items sold and shipping
          charged, minus supplier cost, courier and other costs you entered on
          each order.
        </p>
        {margin ? (
          <>
            <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
              {[
                ["Profit on delivered", formatPkr(margin.profit)],
                ["Losses (refused/returned)", formatPkr(margin.loss)],
                ["Net profit", formatPkr(margin.net)],
                [
                  "Margin",
                  margin.marginPct === null
                    ? "-"
                    : `${margin.marginPct.toFixed(1)}%`,
                ],
              ].map(([label, value]) => (
                <div
                  key={label}
                  className="rounded-lg border border-[var(--a-line)] bg-[var(--a-bg)] p-4"
                >
                  <p className="text-xs text-[var(--a-muted)]">{label}</p>
                  <p className="mono mt-1 text-lg font-semibold">{value}</p>
                </div>
              ))}
            </div>
            {margin.incomplete > 0 && (
              <p className="mt-3 text-xs text-[#ffddb8]">
                {margin.incomplete} delivered order
                {margin.incomplete === 1 ? " has" : "s have"} missing supplier
                or courier costs, so profit may look higher than it is. Open the
                order and fill them in.
              </p>
            )}
          </>
        ) : (
          <p className="text-[var(--a-error)]">Could not load margin data.</p>
        )}
      </section>
      <InsightsPanel range={range} action={insightsAction} />

      <div className="grid gap-4 xl:grid-cols-5">
        <section className="card xl:col-span-3">
          <div className="mb-4 flex items-start justify-between">
            <div>
              <h2 className="text-xl font-bold">Top-Selling Products</h2>
              <p className="text-xs text-[var(--a-muted)]">
                Highest revenue in the selected period
              </p>
            </div>
            <Link
              href="/admin/products"
              className="text-sm font-bold hover:text-[var(--a-primary)]"
            >
              View All
            </Link>
          </div>
          {top.length === 0 ? (
            <p className="py-6 text-sm text-[var(--a-muted)]">
              No sales in this period yet.
            </p>
          ) : (
            <ul>
              {top.map((p, i) => (
                <li
                  key={p.title}
                  className="flex items-center gap-4 border-t border-[var(--a-line)] py-3 first:border-t-0"
                >
                  <span className="flex h-12 w-12 items-center justify-center rounded-lg bg-[var(--a-elev)] font-[Mulish] text-lg font-bold text-[var(--a-muted)]">
                    {i + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-bold">{p.title}</p>
                    <p className="mono text-xs text-[var(--a-muted)]">
                      {p.units} unit{p.units === 1 ? "" : "s"}
                    </p>
                  </div>
                  <p className="mono font-semibold">{formatPkr(p.revenue)}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="card xl:col-span-2">
          <div className="mb-4 flex items-start justify-between">
            <div>
              <h2 className="text-xl font-bold">Recent Transactions</h2>
              <p className="text-xs text-[var(--a-muted)]">
                Cash on delivery collected
              </p>
            </div>
            <Link
              href="/admin/orders?status=delivered"
              className="text-sm font-bold hover:text-[var(--a-primary)]"
            >
              Ledger
            </Link>
          </div>
          {delivered.length === 0 ? (
            <p className="py-6 text-sm text-[var(--a-muted)]">
              No delivered orders yet.
            </p>
          ) : (
            <ul className="space-y-3">
              {delivered.map((o) => (
                <li key={o.id} className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#003915] text-[#6bff8f]">
                    <Icon name="local_shipping" size={18} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">
                      COD · {o.order_number}
                    </p>
                    <p className="text-xs text-[var(--a-muted)]">
                      {whenTime(o.created_at)}
                    </p>
                  </div>
                  <p className="mono font-semibold text-[#6bff8f]">
                    +{formatPkr(o.total)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section>
        <div className="mb-3 flex items-end justify-between">
          <div>
            <h2 className="text-xl font-bold">Recent Orders</h2>
            <p className="text-xs text-[var(--a-muted)]">
              Latest orders and HHC fulfilment
            </p>
          </div>
          <Link
            href="/admin/orders"
            className="text-sm font-bold hover:text-[var(--a-primary)]"
          >
            Manage All Orders
          </Link>
        </div>
        <div className="overflow-x-auto rounded-xl border border-[var(--a-line)] bg-[var(--a-card)]">
          <table className="w-full text-left text-sm">
            <thead className="text-xs uppercase tracking-wider">
              <tr>
                <th className="p-4">Order ID</th>
                <th className="p-4">Customer</th>
                <th className="p-4">Date</th>
                <th className="p-4">Total (PKR)</th>
                <th className="p-4">Payment</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {recent.length === 0 && (
                <tr>
                  <td colSpan={7} className="p-6 text-[var(--a-muted)]">
                    No orders yet.
                  </td>
                </tr>
              )}
              {recent.slice(0, 8).map((o) => (
                <tr key={o.id} className="border-t border-[var(--a-line)]">
                  <td className="mono p-4">{o.order_number}</td>
                  <td className="p-4 font-semibold">{o.customer_name}</td>
                  <td className="mono p-4 text-[var(--a-muted)]">
                    {when(o.created_at)}
                  </td>
                  <td className="mono p-4">{formatPkr(o.total)}</td>
                  <td className="p-4 text-xs text-[var(--a-muted)]">COD</td>
                  <td className="p-4">
                    <StatusPill
                      status={o.status}
                      label={STATUS_LABEL[o.status]}
                    />
                  </td>
                  <td className="p-4 text-right">
                    <Link
                      href={`/admin/orders/${o.id}`}
                      className="font-semibold text-[var(--a-muted)] hover:text-white"
                    >
                      View Details
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
