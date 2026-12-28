import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin/auth";
import { ActionForm } from "@/components/action-form";
import { formatPkr } from "@/modules/catalog/helpers";
import {
  getOrder,
  NEXT_STATUSES,
  STATUS_LABEL,
  type OrderStatus,
} from "@/modules/orders/admin-repository";
import {
  changeStatusAction,
  recordCallAction,
  saveFulfilmentAction,
} from "../actions";

const input = "rounded border border-neutral-300 px-2 py-1.5 text-sm w-full";
const label = "flex flex-col gap-1 text-xs text-neutral-600";
const when = (s: string) =>
  new Date(s).toLocaleString("en-PK", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Karachi",
  });

export default async function OrderPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const found = await getOrder(id);
  if (!found) notFound();
  const { order: o, items, history } = found;
  const canCall =
    o.status === "pending_verification" || o.status === "unverified";
  const next = NEXT_STATUSES[o.status];
  const hhcDetails = [
    `Name: ${o.customer_name}`,
    `Phone: ${o.customer_phone}`,
    `City: ${o.city}`,
    `Address: ${o.address}`,
    o.landmark ? `Landmark: ${o.landmark}` : null,
    o.notes ? `Notes: ${o.notes}` : null,
    "Items:",
    ...items.map(
      (i) =>
        `- ${i.title_snapshot}${i.variant_snapshot ? ` (${i.variant_snapshot})` : ""} x ${i.quantity}`,
    ),
    `Cash to collect (COD): ${formatPkr(o.total)}`,
  ]
    .filter(Boolean)
    .join("\n");
  const cost = items.reduce(
    (s, i) => s + (i.unit_supplier_cost ?? 0) * i.quantity,
    0,
  );
  const costKnown = items.every((i) => i.unit_supplier_cost !== null);
  const money = (v: number | null) => (v === null ? "" : String(v));

  return (
    <section className="space-y-8">
      <div>
        <Link
          href="/admin/orders"
          className="text-sm text-neutral-500 underline"
        >
          ← Orders
        </Link>
        <h1 className="text-2xl font-semibold">
          {o.order_number}{" "}
          <span className="text-base font-normal text-neutral-600">
            {STATUS_LABEL[o.status]}
          </span>
        </h1>
        <p className="text-sm text-neutral-600">
          Placed {when(o.created_at)}
          {o.utm_source
            ? ` · source: ${o.utm_source}${o.utm_campaign ? ` / ${o.utm_campaign}` : ""}`
            : ""}
        </p>
      </div>

      {o.risk_flag && (
        <p
          role="alert"
          className="rounded border border-amber-300 bg-amber-50 p-3 text-sm"
        >
          ⚠ Flagged: {o.risk_reason}
        </p>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-2 rounded border p-4 text-sm">
          <h2 className="font-semibold">Customer and delivery</h2>
          <p>{o.customer_name}</p>
          <p>
            <a href={`tel:${o.customer_phone}`} className="underline">
              {o.customer_phone}
            </a>{" "}
            (tap to call)
          </p>
          <p>
            {o.address}, {o.city}
          </p>
          {o.landmark && <p>Landmark: {o.landmark}</p>}
          {o.notes && <p>Customer notes: {o.notes}</p>}
          <details>
            <summary className="cursor-pointer text-xs underline">
              Copy details for the HHC portal
            </summary>
            <textarea
              readOnly
              rows={10}
              defaultValue={hhcDetails}
              className="mt-2 w-full rounded border p-2 font-mono text-xs"
            />
          </details>
        </div>
        <div className="space-y-2 rounded border p-4 text-sm">
          <h2 className="font-semibold">Items</h2>
          <ul className="space-y-1">
            {items.map((i) => (
              <li key={i.id}>
                {i.title_snapshot}
                {i.variant_snapshot ? ` (${i.variant_snapshot})` : ""} ×{" "}
                {i.quantity}: {formatPkr(i.unit_price * i.quantity)}
              </li>
            ))}
          </ul>
          <p className="border-t pt-2">
            Subtotal {formatPkr(o.subtotal)} ·{" "}
            {o.discount_amount
              ? `Discount ${o.coupon_code ?? ""} -${formatPkr(o.discount_amount)} · `
              : ""}
            Shipping {formatPkr(o.shipping_fee_charged)} ·{" "}
            <strong>Total {formatPkr(o.total)}</strong>
          </p>
          <p className="text-xs text-neutral-600">
            {costKnown
              ? `Supplier cost ${formatPkr(cost)} · estimated margin before courier ${formatPkr(o.subtotal - (o.discount_amount ?? 0) - cost)}`
              : "Some items have no supplier cost, so margin cannot be calculated."}
          </p>
        </div>
      </div>

      <div className="space-y-3 rounded border p-4">
        <h2 className="font-semibold">Phone confirmation</h2>
        <p className="text-sm text-neutral-600">
          Calls made: {o.call_attempts}
          {o.confirmation_note ? ` · last note: ${o.confirmation_note}` : ""}
        </p>
        {canCall ? (
          <ActionForm
            action={recordCallAction}
            submitLabel="Save call result"
            className="space-y-2"
          >
            <input type="hidden" name="id" value={o.id} />
            <div className="flex flex-wrap gap-4 text-sm">
              <label>
                <input type="radio" name="outcome" value="confirmed" required />{" "}
                Customer confirmed
              </label>
              <label>
                <input type="radio" name="outcome" value="no_answer" /> No
                answer
              </label>
              <label>
                <input type="radio" name="outcome" value="denied" /> Customer
                denied the order
              </label>
            </div>
            <label className={label}>
              Note (optional)
              <input name="note" className={input} />
            </label>
          </ActionForm>
        ) : (
          <p className="text-sm">
            {o.status === "cancelled"
              ? `Cancelled${o.cancel_reason ? `: ${o.cancel_reason}` : ""}`
              : o.confirmed_at
                ? `Confirmed ${when(o.confirmed_at)}`
                : "No further calls needed."}
          </p>
        )}
      </div>

      <div className="space-y-3 rounded border p-4">
        <h2 className="font-semibold">HHC, courier and costs</h2>
        <ActionForm
          action={saveFulfilmentAction}
          submitLabel="Save"
          className="space-y-3"
        >
          <input type="hidden" name="id" value={o.id} />
          <div className="grid gap-3 md:grid-cols-3">
            <label className={label}>
              HHC order reference
              <input
                name="supplier_order_reference"
                defaultValue={o.supplier_order_reference ?? ""}
                className={input}
              />
            </label>
            <label className={label}>
              Courier
              <input
                name="courier_name"
                defaultValue={o.courier_name ?? ""}
                className={input}
              />
            </label>
            <label className={label}>
              Tracking number
              <input
                name="tracking_number"
                defaultValue={o.tracking_number ?? ""}
                className={input}
              />
            </label>
            <label className={`${label} md:col-span-3`}>
              Tracking link (optional)
              <input
                name="tracking_url"
                defaultValue={o.tracking_url ?? ""}
                className={input}
              />
            </label>
            <label className={label}>
              Actual courier cost (Rs)
              <input
                name="actual_courier_cost"
                defaultValue={money(o.actual_courier_cost)}
                className={input}
              />
            </label>
            <label className={label}>
              Return cost (Rs)
              <input
                name="return_cost"
                defaultValue={money(o.return_cost)}
                className={input}
              />
            </label>
            <label className={label}>
              Other cost (Rs)
              <input
                name="other_cost"
                defaultValue={money(o.other_cost)}
                className={input}
              />
            </label>
          </div>
        </ActionForm>
      </div>

      {next.length > 0 && (
        <div className="space-y-3 rounded border p-4">
          <h2 className="font-semibold">Move order forward</h2>
          <p className="text-xs text-neutral-600">
            Save the HHC reference before “Sent to HHC”, and the courier before
            “Dispatched”. Cancelling needs a reason.
          </p>
          <div className="flex flex-wrap gap-4">
            {next.map((s: OrderStatus) => (
              <ActionForm
                key={s}
                action={changeStatusAction}
                submitLabel={STATUS_LABEL[s]}
                danger={s === "cancelled" || s === "refused"}
                className="flex flex-wrap items-end gap-2"
              >
                <input type="hidden" name="id" value={o.id} />
                <input type="hidden" name="to" value={s} />
                <label className={label}>
                  {s === "cancelled" ? "Reason (required)" : "Note (optional)"}
                  <input
                    name="note"
                    required={s === "cancelled"}
                    className={input}
                  />
                </label>
              </ActionForm>
            ))}
          </div>
        </div>
      )}

      <div className="space-y-2">
        <h2 className="font-semibold">History</h2>
        <ol className="space-y-1 text-sm">
          {history.map((h) => (
            <li key={h.id}>
              {when(h.created_at)}:{" "}
              {h.from_status === h.to_status
                ? ""
                : `${h.from_status ? STATUS_LABEL[h.from_status as OrderStatus] + " → " : ""}${STATUS_LABEL[h.to_status as OrderStatus] ?? h.to_status}`}
              {h.note ? ` (${h.note})` : ""}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
