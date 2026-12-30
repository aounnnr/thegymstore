"use client";

import { withNetworkGuard } from "@/lib/network-guard";
import { useActionState } from "react";
import { submitReviewAction, type ReviewState } from "./review-actions";

const input = "w-full rounded border border-neutral-300 px-3 py-2 text-sm";

export function ReviewForm({ productId }: { productId: string }) {
  const [state, action, pending] = useActionState<ReviewState, FormData>(
    withNetworkGuard(submitReviewAction),
    {},
  );
  return (
    <details className="rounded-xl bg-[var(--soft)] p-4">
      <summary className="cursor-pointer text-sm font-semibold">
        Bought this? Verify your purchase to write a review
      </summary>
      <form action={action} className="mt-3 space-y-3">
        <input type="hidden" name="product_id" value={productId} />
        <p className="text-xs text-neutral-600">
          Only customers with a delivered order that includes this product can
          review it. Enter your order number and the phone number you ordered
          with. Reviews appear after we approve them.
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          <input
            name="order_number"
            placeholder="Order number (GS-1001)"
            required
            className={input}
          />
          <input
            name="phone"
            type="tel"
            placeholder="Phone number"
            required
            className={input}
          />
        </div>
        <label className="block text-sm">
          Rating
          <select name="rating" defaultValue="5" className={input}>
            {[5, 4, 3, 2, 1].map((n) => (
              <option key={n} value={n}>
                {n} star{n > 1 ? "s" : ""}
              </option>
            ))}
          </select>
        </label>
        <textarea
          name="body"
          rows={3}
          required
          minLength={5}
          maxLength={1000}
          placeholder="Your review"
          className={input}
        />
        {state.error && (
          <p role="alert" className="text-sm text-red-600">
            {state.error}
          </p>
        )}
        {state.ok && <p className="text-sm text-green-600">{state.ok}</p>}
        <button type="submit" disabled={pending} className="btn">
          {pending ? "Sending…" : "Submit review"}
        </button>
      </form>
    </details>
  );
}
