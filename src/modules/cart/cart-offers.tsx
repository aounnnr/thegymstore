"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Changed } from "@/components/fx/changed";
import { formatPkr } from "@/modules/catalog/helpers";
import {
  upsellsAction,
  type Upsell,
} from "@/app/(storefront)/checkout/actions";
import { addLine, type Quote } from "./cart";
import { useCart } from "./use-cart";

/** Free-shipping progress, bundle nudge and one-tap add-ons for the cart. */
export function CartOffers({ quote }: { quote: Quote }) {
  const { cart, set } = useCart();
  const [items, setItems] = useState<Upsell[]>([]);
  const slugs = quote.lines.map((l) => l.slug).join(",");
  const gap = quote.freeShippingRemaining ?? 0;
  useEffect(() => {
    let live = true;
    upsellsAction(slugs.split(",").filter(Boolean), gap).then((r) => {
      if (live) setItems(r);
    });
    return () => {
      live = false;
    };
  }, [slugs, gap]);

  const t = quote.freeShippingThreshold;
  const base = quote.subtotal - quote.bundleDiscount;
  const pct = t > 0 ? Math.min(100, Math.round((base / t) * 100)) : 0;
  return (
    <div className="space-y-4">
      {quote.freeShippingRemaining !== null && (
        <div className="space-y-1.5" aria-live="polite">
          <p className="text-sm">
            {quote.freeShippingRemaining === 0 ? (
              <strong className="text-green-500">
                You have free shipping.
              </strong>
            ) : (
              <>
                Add{" "}
                <Changed value={quote.freeShippingRemaining}>
                  <strong>{formatPkr(quote.freeShippingRemaining)}</strong>
                </Changed>{" "}
                more for free shipping.
              </>
            )}
          </p>
          <div
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={pct}
            aria-label="Progress to free shipping"
            className="h-2 overflow-hidden rounded-full bg-white/10"
          >
            <div
              className="h-full rounded-full bg-[#e31837] transition-[width] duration-500"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      )}
      {quote.nextTier && (
        <p className="text-sm" aria-live="polite">
          Add <strong>{quote.nextTier.itemsToAdd}</strong> more item
          {quote.nextTier.itemsToAdd > 1 ? "s" : ""} to save{" "}
          <strong>{quote.nextTier.percent}%</strong> on your items.
        </p>
      )}
      {items.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-semibold">
            {gap > 0 ? "Popular add-ons" : "You may also like"}
          </h3>
          <ul className="space-y-2">
            {items.map((p) => (
              <li key={p.slug} className="flex items-center gap-3 text-sm">
                <div className="h-12 w-12 shrink-0 overflow-hidden rounded bg-neutral-100">
                  {p.image && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={p.image.url}
                      alt={p.image.alt ?? p.title}
                      className="h-full w-full object-cover"
                    />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/products/${p.slug}`}
                    className="block truncate font-medium"
                  >
                    {p.title}
                  </Link>
                  <span>{formatPkr(p.price)}</span>
                </div>
                <button
                  type="button"
                  className="rounded border border-neutral-400 px-2.5 py-1 text-xs font-semibold hover:bg-white/10"
                  aria-label={`Add ${p.title} to cart`}
                  onClick={() => set(addLine(cart, p.variantId, 1))}
                >
                  + Add
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
