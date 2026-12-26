import Link from "next/link";
import { requireAdmin } from "@/lib/admin/auth";
import { formatPkr } from "@/modules/catalog/helpers";
import {
  listOrders,
  STATUSES,
  STATUS_LABEL,
  type OrderStatus,
} from "@/modules/orders/admin-repository";

export const metadata = { title: "Orders" };
const when = (s: string) =>
  new Date(s).toLocaleString("en-PK", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Karachi",
  });

export default async function OrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string; flagged?: string }>;
}) {
  await requireAdmin();
  const sp = await searchParams;
  const orders = await listOrders({
    status: sp.status,
    q: sp.q,
    flagged: sp.flagged === "1",
  });
  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-semibold">Orders</h1>
      <form className="flex flex-wrap items-center gap-2 text-sm">
        <input
          name="q"
          defaultValue={sp.q}
          placeholder="Order number, phone or name"
          className="rounded border border-neutral-300 px-2 py-1"
        />
        <select
          name="status"
          defaultValue={sp.status ?? ""}
          className="rounded border border-neutral-300 px-2 py-1"
        >
          <option value="">All statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {STATUS_LABEL[s]}
            </option>
          ))}
        </select>
        <label className="flex items-center gap-1">
          <input
            type="checkbox"
            name="flagged"
            value="1"
            defaultChecked={sp.flagged === "1"}
          />{" "}
          Flagged only
        </label>
        <button className="rounded border px-3 py-1">Filter</button>
        <Link href="/admin/orders" className="underline">
          Clear
        </Link>
      </form>
      <div className="overflow-x-auto rounded border">
        <table className="w-full text-left text-sm">
          <thead className="bg-neutral-50 text-xs uppercase text-neutral-500">
            <tr>
              <th className="p-2">Order</th>
              <th className="p-2">Placed</th>
              <th className="p-2">Customer</th>
              <th className="p-2">City</th>
              <th className="p-2">Total</th>
              <th className="p-2">Status</th>
            </tr>
          </thead>
          <tbody>
            {orders.length === 0 && (
              <tr>
                <td colSpan={6} className="p-4 text-neutral-500">
                  No orders found.
                </td>
              </tr>
            )}
            {orders.map((o) => (
              <tr key={o.id} className="border-t">
                <td className="p-2">
                  <Link href={`/admin/orders/${o.id}`} className="underline">
                    {o.order_number}
                  </Link>
                  {o.risk_flag && (
                    <span title="Flagged" className="ml-1 text-amber-600">
                      ⚠
                    </span>
                  )}
                </td>
                <td className="p-2">{when(o.created_at)}</td>
                <td className="p-2">
                  {o.customer_name}
                  <br />
                  <span className="text-xs text-neutral-500">
                    {o.customer_phone}
                  </span>
                </td>
                <td className="p-2">{o.city}</td>
                <td className="p-2">{formatPkr(o.total)}</td>
                <td className="p-2">
                  {STATUS_LABEL[o.status as OrderStatus]}
                  {o.status === "pending_verification" ? (
                    <span className="text-xs text-neutral-500">
                      {" "}
                      (call needed)
                    </span>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
