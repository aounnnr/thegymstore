import { PillTabs } from "@/components/fx/pill-tabs";
import { requireAdmin } from "@/lib/admin/auth";
import { analyticsData, surveyBreakdown } from "@/modules/ops/repository";
import { RANGES, RANGE_LABEL, parseRange } from "@/modules/orders/dashboard";
import { formatPkr } from "@/modules/catalog/helpers";

export const metadata = { title: "Analytics & Reports" };
const p = (n: number | null) => (n === null ? "-" : `${n.toFixed(1)}%`);

export default async function AnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string }>;
}) {
  await requireAdmin();
  const range = parseRange((await searchParams).range);
  const [a, survey] = await Promise.all([
    analyticsData(range),
    surveyBreakdown(range),
  ]);
  const stats: [string, string][] = [
    ["Orders", String(a.total)],
    ["Confirmation rate", p(a.confirmationRate)],
    ["Delivery success", p(a.deliveryRate)],
    ["Refused / returned", p(a.failedRate)],
    [
      "Average order value",
      a.aov === null ? "-" : formatPkr(Math.round(a.aov)),
    ],
    ["Customers", String(a.customers)],
    ["Repeat customers", `${a.repeatCustomers} (${p(a.repeatRate)})`],
    ["Coupon orders", `${a.couponOrders} (-${formatPkr(a.couponDiscount)})`],
    ["Bundle orders", `${a.bundleOrders} (-${formatPkr(a.bundleDiscount)})`],
  ];
  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Analytics &amp; Reports</h1>
        <PillTabs
          label="Date range"
          active={`/admin/analytics?range=${range}`}
          tabs={RANGES.map((r) => ({
            href: `/admin/analytics?range=${r}`,
            label: RANGE_LABEL[r],
          }))}
        />
      </div>
      <p className="text-sm opacity-70">
        All figures come from your real orders. Delivery success = delivered ÷
        (delivered + refused + returned); orders still in progress are not
        counted in it.
      </p>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map(([k, v]) => (
          <div key={k} className="rounded border p-3">
            <div className="text-xs opacity-70">{k}</div>
            <div className="text-lg font-semibold">{v}</div>
          </div>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Table title="Cities" rows={a.cities} />
        <Table title="Traffic source (utm_source)" rows={a.sources} />
      </div>
      <div className="rounded border">
        <h2 className="p-3 font-semibold">
          How customers heard about us (survey)
        </h2>
        <table className="w-full text-left text-sm">
          <tbody>
            {survey.map((s) => (
              <tr key={s.label} className="border-t">
                <td className="p-2">{s.label}</td>
                <td className="p-2">{s.n}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {survey.length === 0 && <p className="p-3 text-sm">No answers yet.</p>}
      </div>
      <div className="rounded border">
        <h2 className="p-3 font-semibold">
          Products by revenue (excl. cancelled/unverified)
        </h2>
        <table className="w-full text-left text-sm">
          <tbody>
            {a.products.map((x) => (
              <tr key={x.title} className="border-t">
                <td className="p-2">{x.title}</td>
                <td className="p-2">{x.units} units</td>
                <td className="p-2">{formatPkr(x.revenue)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {a.products.length === 0 && <p className="p-3 text-sm">No data yet.</p>}
      </div>
    </section>
  );
}

function Table({
  title,
  rows,
}: {
  title: string;
  rows: { name: string; orders: number; delivered: number; failed: number }[];
}) {
  return (
    <div className="rounded border">
      <h2 className="p-3 font-semibold">{title}</h2>
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="text-xs uppercase opacity-70">
            <th className="p-2">Name</th>
            <th className="p-2">Orders</th>
            <th className="p-2">Delivered</th>
            <th className="p-2">Failed</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.name} className="border-t">
              <td className="p-2">{r.name}</td>
              <td className="p-2">{r.orders}</td>
              <td className="p-2">{r.delivered}</td>
              <td className="p-2">{r.failed}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {rows.length === 0 && <p className="p-3 text-sm">No data yet.</p>}
    </div>
  );
}
