import Link from "next/link";
import { StatusPill } from "@/components/admin/status-pill";
import { Icon } from "@/components/store/icon";
import { requireAdmin } from "@/lib/admin/auth";
import { formatPkr } from "@/modules/catalog/helpers";
import {
  countByStatus,
  countCatalog,
  listOrders,
  STATUSES,
  STATUS_LABEL,
  type OrderStatus,
} from "@/modules/orders/admin-repository";

const BAR: Record<OrderStatus, string> = {
  pending_verification: "#ee9800",
  unverified: "#ee9800",
  confirmed: "#59b9c5",
  submitted_to_supplier: "#59b9c5",
  dispatched: "#59b9c5",
  delivered: "#21c45d",
  cancelled: "#ff5451",
  refused: "#ff5451",
  returned: "#a1a1aa",
};

function Stat({
  title,
  sub,
  value,
  icon,
  tone = "#a1a1aa",
  href,
  pill,
}: {
  title: string;
  sub: string;
  value: string | number;
  icon: string;
  tone?: string;
  href: string;
  pill?: React.ReactNode;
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
          className="flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--a-elev)]"
          style={{ color: tone }}
        >
          <Icon name={icon} size={20} />
        </span>
      </div>
      <div className="flex items-end justify-between gap-2">
        <p className="font-[Mulish] text-3xl font-bold tabular-nums">{value}</p>
        {pill}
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

export default async function AdminHome() {
  await requireAdmin();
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
  const [catalog, recent] = await Promise.all([
    countCatalog().catch(() => null),
    listOrders({})
      .then((o) => o.slice(0, 8))
      .catch(() => []),
  ]);
  const n = (s: OrderStatus) => counts[s] ?? 0;
  const total = STATUSES.reduce((a, s) => a + n(s), 0);
  const inProgress =
    n("confirmed") + n("submitted_to_supplier") + n("dispatched");
  const lost = n("cancelled") + n("refused") + n("returned");
  const pending = n("pending_verification");
  return (
    <div className="space-y-6">
      {pending > 0 && (
        <Link
          href="/admin/orders?status=pending_verification"
          className="flex items-center gap-3 rounded-lg border border-[var(--a-warning)] bg-[#472a00] p-3 text-sm font-semibold text-[#ffddb8]"
        >
          <Icon name="call" size={18} />
          {pending} order{pending === 1 ? "" : "s"} waiting for a confirmation
          call
        </Link>
      )}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        <Stat
          title="Total Orders"
          sub="All time"
          value={total}
          icon="shopping_bag"
          href="/admin/orders"
        />
        <Stat
          title="Pending Call"
          sub="Waiting for owner confirmation"
          value={pending}
          icon="call"
          tone="#ee9800"
          href="/admin/orders?status=pending_verification"
          pill={
            pending > 0 ? (
              <span className="rounded-md bg-[#472a00] px-2 py-1 text-xs font-bold text-[#ffddb8]">
                Call now
              </span>
            ) : null
          }
        />
        <Stat
          title="In Progress"
          sub="Confirmed, sent to HHC or dispatched"
          value={inProgress}
          icon="local_shipping"
          tone="#59b9c5"
          href="/admin/orders?status=confirmed"
        />
        <Stat
          title="Delivered"
          sub="Completed orders"
          value={n("delivered")}
          icon="task_alt"
          tone="#21c45d"
          href="/admin/orders?status=delivered"
        />
        <Stat
          title="Cancelled, Refused, Returned"
          sub="Orders that did not complete"
          value={lost}
          icon="assignment_return"
          tone="#ff5451"
          href="/admin/orders?status=cancelled"
        />
        <Stat
          title="Products"
          sub={catalog ? `Across ${catalog.categories} categories` : "Catalog"}
          value={catalog ? catalog.products : "-"}
          icon="inventory_2"
          href="/admin/products"
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <section className="card xl:col-span-2">
          <h2 className="text-xl font-bold">Order Status Breakdown</h2>
          <p className="mb-5 text-xs text-[var(--a-muted)]">
            {total} total orders across fulfilment stages
          </p>
          <ul className="space-y-3">
            {STATUSES.map((s) => {
              const pct = total ? (n(s) / total) * 100 : 0;
              return (
                <li key={s}>
                  <Link href={`/admin/orders?status=${s}`} className="block">
                    <div className="mb-1 flex justify-between text-sm">
                      <span>{STATUS_LABEL[s]}</span>
                      <span className="mono text-[var(--a-muted)]">
                        {n(s)} ({pct.toFixed(1)}%)
                      </span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-[var(--a-elev)]">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${pct}%`, background: BAR[s] }}
                      />
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
        <section className="card">
          <h2 className="text-xl font-bold">Quick Links</h2>
          <p className="mb-4 text-xs text-[var(--a-muted)]">
            Common daily tasks
          </p>
          <ul className="space-y-2 text-sm font-semibold">
            {[
              [
                "/admin/orders?status=pending_verification",
                "call",
                "Orders waiting for a call",
              ],
              ["/admin/orders?flagged=1", "flag", "Flagged orders"],
              ["/admin/products/new", "add_circle", "Add a product"],
              ["/admin/categories", "category", "Manage categories"],
              ["/", "storefront", "Open the store"],
            ].map(([href, icon, label]) => (
              <li key={href}>
                <Link
                  href={href}
                  className="flex items-center gap-3 rounded-lg border border-[var(--a-line)] bg-[var(--a-bg)] px-3 py-2.5 hover:border-[var(--a-primary)]"
                >
                  <Icon
                    name={icon}
                    size={18}
                    className="text-[var(--a-primary)]"
                  />
                  {label}
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-xs text-[var(--a-muted)]">
            Sales, margin and AI analytics charts come in a later module.
          </p>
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
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {recent.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-6 text-[var(--a-muted)]">
                    No orders yet.
                  </td>
                </tr>
              )}
              {recent.map((o) => (
                <tr key={o.id} className="border-t border-[var(--a-line)]">
                  <td className="mono p-4">{o.order_number}</td>
                  <td className="p-4 font-semibold">{o.customer_name}</td>
                  <td className="mono p-4 text-[var(--a-muted)]">
                    {when(o.created_at)}
                  </td>
                  <td className="mono p-4">{formatPkr(o.total)}</td>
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
