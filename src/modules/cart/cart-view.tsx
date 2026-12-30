"use client";

import Link from "next/link";
import { CartOffers } from "./cart-offers";
import { Changed } from "@/components/fx/changed";
import { useEffect, useState } from "react";
import { quoteCartAction } from "@/app/(storefront)/checkout/actions";
import { formatPkr } from "@/modules/catalog/helpers";
import { removeLine, setQuantity, type Quote } from "./cart";
import { useCart } from "./use-cart";

export function useQuote() {
  const { cart, set } = useCart();
  const key = JSON.stringify(cart);
  const [result, setResult] = useState<{
    key: string;
    quote: Quote | null;
  } | null>(null);
  useEffect(() => {
    if (key === "[]") return;
    let live = true;
    quoteCartAction(JSON.parse(key)).then((q) => {
      if (live) setResult({ key, quote: q });
    });
    return () => {
      live = false;
    };
  }, [key]);
  const current = cart.length > 0 && result?.key === key ? result : null;
  return {
    cart,
    set,
    quote: current?.quote ?? null,
    failed: current !== null && current.quote === null,
    loading: cart.length > 0 && current === null,
  };
}

export function Summary({
  quote,
  discount = 0,
}: {
  quote: Quote;
  discount?: number;
}) {
  return (
    <dl className="space-y-1 text-sm">
      <div className="flex justify-between">
        <dt>Subtotal</dt>
        <dd>
          <Changed value={quote.subtotal}>{formatPkr(quote.subtotal)}</Changed>
        </dd>
      </div>
      {quote.bundleDiscount > 0 && (
        <div className="flex justify-between">
          <dt>Bundle savings</dt>
          <dd>
            <Changed value={quote.bundleDiscount}>
              -{formatPkr(quote.bundleDiscount)}
            </Changed>
          </dd>
        </div>
      )}
      {discount > 0 && (
        <div className="flex justify-between">
          <dt>Discount</dt>
          <dd>
            <Changed value={discount}>-{formatPkr(discount)}</Changed>
          </dd>
        </div>
      )}
      <div className="flex justify-between">
        <dt>Shipping</dt>
        <dd>
          {quote.shippingEnabled
            ? formatPkr(quote.shippingFee)
            : "Free shipping"}
        </dd>
      </div>
      <div className="flex justify-between border-t pt-1 text-base font-semibold">
        <dt>Total (cash on delivery)</dt>
        <dd>
          <Changed value={quote.total - discount}>
            {formatPkr(quote.total - discount)}
          </Changed>
        </dd>
      </div>
    </dl>
  );
}

export function CartView() {
  const { cart, set, quote, failed, loading } = useQuote();
  if (cart.length === 0) {
    return (
      <p className="text-neutral-600">
        Your cart is empty.{" "}
        <Link href="/products" className="underline">
          Browse products
        </Link>
      </p>
    );
  }
  if (failed)
    return (
      <p role="alert" className="text-red-600">
        We could not load your cart right now. Please try again in a moment.
      </p>
    );
  if (loading || !quote)
    return <p className="text-neutral-500">Loading your cart…</p>;
  const hasUnavailable = quote.lines.some((l) => !l.available);
  const canCheckout = quote.lines.some((l) => l.available) && !hasUnavailable;
  return (
    <div className="grid gap-8 md:grid-cols-[1fr_20rem]">
      <ul className="space-y-3">
        {quote.lines.map((l) => (
          <li key={l.variantId} className="flex gap-3 card">
            <div className="h-20 w-20 shrink-0 overflow-hidden rounded bg-neutral-100">
              {l.image && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={l.image.url}
                  alt={l.image.alt ?? l.title}
                  className="h-full w-full object-cover"
                />
              )}
            </div>
            <div className="flex-1 space-y-1 text-sm">
              <p className="font-medium">
                {l.available && l.slug ? (
                  <Link href={`/products/${l.slug}`}>{l.title}</Link>
                ) : (
                  l.title
                )}
              </p>
              {l.variantLabel && (
                <p className="text-neutral-500">{l.variantLabel}</p>
              )}
              {l.available ? (
                <p>{formatPkr(l.unitPrice)} each</p>
              ) : (
                <p role="alert" className="text-red-600">
                  Not available. Please remove it.
                </p>
              )}
              <div className="flex items-center gap-3">
                <label>
                  Qty
                  <select
                    value={l.quantity}
                    onChange={(e) =>
                      set(
                        setQuantity(cart, l.variantId, Number(e.target.value)),
                      )
                    }
                    className="ml-1 rounded border border-neutral-300 px-1 py-0.5"
                  >
                    {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
                      <option key={n}>{n}</option>
                    ))}
                  </select>
                </label>
                <button
                  type="button"
                  className="underline"
                  onClick={() => set(removeLine(cart, l.variantId))}
                >
                  Remove
                </button>
              </div>
            </div>
            {l.available && (
              <p className="text-sm font-medium">
                {formatPkr(l.unitPrice * l.quantity)}
              </p>
            )}
          </li>
        ))}
      </ul>
      <aside className="h-fit space-y-4 card">
        <CartOffers quote={quote} />
        <Summary quote={quote} />
        {quote.delivery && (
          <p className="text-xs text-neutral-600">
            Estimated delivery: <strong>{quote.delivery}</strong>, after we
            confirm your order by phone.
          </p>
        )}
        {canCheckout ? (
          <Link href="/checkout" className="btn block">
            Checkout
          </Link>
        ) : (
          <p className="text-sm text-red-600">
            Remove unavailable items to continue.
          </p>
        )}
      </aside>
    </div>
  );
}
