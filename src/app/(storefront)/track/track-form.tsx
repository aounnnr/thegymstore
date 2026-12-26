"use client";

import { useActionState } from "react";
import { trackOrderAction, type TrackState } from "../checkout/actions";
import { formatPkr } from "@/modules/catalog/helpers";

const LABELS: Record<string, string> = {
  pending_verification: "Order received, waiting for our confirmation call",
  unverified: "We could not reach you yet. We will try again",
  confirmed: "Confirmed by phone",
  submitted_to_supplier: "Being prepared for dispatch",
  dispatched: "On its way to you",
  delivered: "Delivered",
  cancelled: "Cancelled",
  refused: "Refused on delivery",
  returned: "Returned",
};
const when = (s: string) =>
  new Date(s).toLocaleString("en-PK", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Karachi",
  });

export function TrackForm() {
  const [state, action, pending] = useActionState<TrackState, FormData>(
    trackOrderAction,
    {},
  );
  const o = state.order;
  const input = "w-full rounded border border-neutral-300 px-3 py-2";
  return (
    <div className="space-y-6">
      <form action={action} className="max-w-sm space-y-3">
        <label className="block text-sm">
          Order number
          <input
            name="order_number"
            defaultValue={state.fields?.order_number}
            required
            placeholder="GS-1001"
            className={input}
          />
        </label>
        <label className="block text-sm">
          Phone number used for the order
          <input
            name="phone"
            defaultValue={state.fields?.phone}
            type="tel"
            required
            placeholder="0300 1234567"
            className={input}
          />
        </label>
        {state.error && (
          <p role="alert" className="text-sm text-red-600">
            {state.error}
          </p>
        )}
        <button
          disabled={pending}
          className="rounded bg-black px-4 py-2 text-white disabled:opacity-60"
        >
          {pending ? "Checking…" : "Track order"}
        </button>
      </form>
      {o && (
        <section
          className="max-w-xl space-y-3 rounded border p-4"
          aria-live="polite"
        >
          <h2 className="text-lg font-semibold">Order {o.order_number}</h2>
          <p>
            <strong>{LABELS[o.status] ?? o.status}</strong>
          </p>
          {o.courier_name && (
            <p className="text-sm">
              Courier: {o.courier_name}
              {o.tracking_number
                ? `, tracking number ${o.tracking_number}`
                : ""}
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
                {i.title}
                {i.variant ? ` (${i.variant})` : ""} × {i.quantity},{" "}
                {formatPkr(i.unit_price)} each
              </li>
            ))}
          </ul>
          <p className="text-sm">
            Subtotal {formatPkr(o.subtotal)}, shipping{" "}
            {o.shipping_fee > 0 ? formatPkr(o.shipping_fee) : "free"},{" "}
            <strong>total {formatPkr(o.total)}</strong>, cash on delivery.
          </p>
          <ol className="space-y-1 border-t pt-2 text-xs text-neutral-600">
            {o.history.map((h, n) => (
              <li key={n}>
                {when(h.at)}: {LABELS[h.status] ?? h.status}
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}
