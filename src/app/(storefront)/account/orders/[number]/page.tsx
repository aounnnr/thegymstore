import Link from "next/link";
import { notFound } from "next/navigation";
import { requireCustomer } from "@/lib/customer";
import { getMyOrder } from "@/modules/accounts/repository";
import { formatPkr } from "@/modules/catalog/helpers";
import { CUSTOMER_STATUS_LABEL, karachiTime } from "@/modules/orders/labels";

export const metadata = {
  title: "Order details",
  robots: { index: false, follow: false },
};

export default async function MyOrderPage({
  params,
}: {
  params: Promise<{ number: string }>;
}) {
  const { number } = await params;
  if (!/^GS-\d{3,9}$/.test(number)) notFound();
  const c = await requireCustomer(`/account/orders/${number}`);
  const o = await getMyOrder(c.id, number).catch(() => "error" as const);
  if (o === "error")
    return (
      <p role="alert" className="text-red-600">
        We could not load this order right now. Please try again in a moment.
      </p>
    );
  if (!o) notFound();
  return (
    <main className="mx-auto max-w-2xl space-y-4">
      <p>
        <Link href="/account/orders" className="text-sm underline">
          ← My orders
        </Link>
      </p>
      <h1 className="text-2xl font-semibold">Order {o.order_number}</h1>
      <p>
        <strong>{CUSTOMER_STATUS_LABEL[o.status] ?? o.status}</strong>
      </p>
      {o.courier_name && (
        <p className="text-sm">
          Courier: {o.courier_name}
          {o.tracking_number ? `, tracking number ${o.tracking_number}` : ""}
          {o.tracking_url && /^https?:\/\//.test(o.tracking_url) && (
            <>
              {" "}
              (
              <a
                href={o.tracking_url}
                target="_blank"
                rel="noopener noreferrer"
                className="underline"
              >
                track with courier
              </a>
              )
            </>
          )}
        </p>
      )}
      <ul className="text-sm">
        {o.items.map((i, n) => (
          <li key={n}>
            {i.title_snapshot}
            {i.variant_snapshot ? ` (${i.variant_snapshot})` : ""} ×{" "}
            {i.quantity}, {formatPkr(i.unit_price)} each
          </li>
        ))}
      </ul>
      <p className="text-sm">
        Subtotal {formatPkr(o.subtotal)}, shipping{" "}
        {o.shipping_fee_charged > 0
          ? formatPkr(o.shipping_fee_charged)
          : "free"}
        , <strong>total {formatPkr(o.total)}</strong>, cash on delivery.
      </p>
      <p className="text-sm text-neutral-600">
        Delivering to: {o.address}, {o.city}
      </p>
      <ol className="space-y-1 border-t pt-2 text-xs text-neutral-600">
        {o.history.map((h, n) => (
          <li key={n}>
            {karachiTime(h.created_at)}:{" "}
            {CUSTOMER_STATUS_LABEL[h.to_status] ?? h.to_status}
          </li>
        ))}
      </ol>
    </main>
  );
}
