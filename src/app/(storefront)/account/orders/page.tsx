import Link from "next/link";
import { requireCustomer } from "@/lib/customer";
import { listMyOrders } from "@/modules/accounts/repository";
import { formatPkr } from "@/modules/catalog/helpers";
import { CUSTOMER_STATUS_LABEL, karachiTime } from "@/modules/orders/labels";

export const metadata = {
  title: "My orders",
  robots: { index: false, follow: false },
};

export default async function MyOrdersPage() {
  const c = await requireCustomer("/account/orders");
  const orders = await listMyOrders(c.id).catch(() => null);
  return (
    <main className="mx-auto max-w-2xl space-y-4">
      <p>
        <Link href="/account" className="text-sm underline">
          ← My account
        </Link>
      </p>
      <h1 className="text-2xl font-semibold">My orders</h1>
      {orders === null ? (
        <p role="alert" className="text-red-600">
          We could not load your orders right now. Please try again in a moment.
        </p>
      ) : orders.length === 0 ? (
        <p className="text-neutral-600">
          No orders yet. Orders you place while logged in appear here. Orders
          you placed as a guest before creating an account do not, but you can
          still follow them on the{" "}
          <Link href="/track" className="underline">
            tracking page
          </Link>
          .
        </p>
      ) : (
        <ul className="space-y-2">
          {orders.map((o) => (
            <li key={o.order_number} className="rounded border p-3 text-sm">
              <Link
                href={`/account/orders/${o.order_number}`}
                className="font-medium underline"
              >
                {o.order_number}
              </Link>
              <span className="ml-2 text-neutral-500">
                {karachiTime(o.created_at)}
              </span>
              <p>
                {CUSTOMER_STATUS_LABEL[o.status] ?? o.status} ·{" "}
                {formatPkr(o.total)}
              </p>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
