"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import {
  couponPreviewAction,
  placeOrderAction,
  type CheckoutState,
} from "@/app/(storefront)/checkout/actions";
import { Summary, useQuote } from "./cart-view";
import { ProgressButton } from "@/components/fx/progress-button";
import { attributionAllowed } from "@/modules/consent/consent";
import { UTM_KEY } from "./utm-capture";

const input = "w-full rounded border border-neutral-300 px-3 py-2";

export function CheckoutForm({
  prefill,
  email,
  signedIn,
}: {
  prefill?: Record<string, string>;
  email: string | null;
  signedIn: boolean;
}) {
  const { cart, quote, failed, loading } = useQuote();
  const [state, action] = useActionState<CheckoutState, FormData>(
    placeOrderAction,
    {},
  );
  const [code, setCode] = useState("");
  const [applied, setApplied] = useState<{
    code: string;
    discount: number;
  } | null>(null);
  const [couponMsg, setCouponMsg] = useState("");
  const [key] = useState(() => crypto.randomUUID());
  const [utm] = useState<Record<string, string>>(() => {
    try {
      return typeof window === "undefined" || !attributionAllowed()
        ? {}
        : JSON.parse(window.localStorage.getItem(UTM_KEY) ?? "{}");
    } catch {
      return {};
    }
  });

  async function applyCoupon() {
    if (!quote) return;
    const r = await couponPreviewAction(code, quote.subtotal);
    if ("discount" in r) {
      setApplied({ code: code.trim().toUpperCase(), discount: r.discount });
      setCouponMsg("");
    } else {
      setApplied(null);
      setCouponMsg(r.error);
    }
  }

  if (cart.length === 0)
    return (
      <p className="text-neutral-600">
        Your cart is empty.{" "}
        <Link href="/products" className="underline">
          Browse products
        </Link>
      </p>
    );
  if (failed)
    return (
      <p role="alert" className="text-red-600">
        We could not load your cart right now. Please try again in a moment.
      </p>
    );
  if (loading || !quote) return <p className="text-neutral-500">Loading…</p>;
  if (quote.lines.some((l) => !l.available))
    return (
      <p role="alert" className="text-red-600">
        Some items are not available.{" "}
        <Link href="/cart" className="underline">
          Review your cart
        </Link>
      </p>
    );

  return (
    <form action={action} className="grid gap-8 md:grid-cols-[1fr_20rem]">
      <div className="space-y-3">
        <p className="text-sm text-neutral-600">
          {signedIn ? (
            <>Logged in as {email}. Your saved details are filled in.</>
          ) : (
            <>
              Checking out as a guest.{" "}
              <Link
                href="/account/login?next=%2Fcheckout"
                className="underline"
              >
                Log in
              </Link>{" "}
              or{" "}
              <Link
                href="/account/signup?next=%2Fcheckout"
                className="underline"
              >
                create an account
              </Link>{" "}
              to save your details.
            </>
          )}
        </p>
        <input type="hidden" name="idempotency_key" value={key} />
        <input type="hidden" name="coupon" value={applied?.code ?? ""} />
        <input type="hidden" name="cart" value={JSON.stringify(cart)} />
        {["utm_source", "utm_medium", "utm_campaign"].map((k) => (
          <input key={k} type="hidden" name={k} value={utm[k] ?? ""} />
        ))}
        <label className="block text-sm">
          Full name
          <input
            name="name"
            defaultValue={state.fields?.name ?? prefill?.name}
            required
            autoComplete="name"
            className={input}
          />
        </label>
        <label className="block text-sm">
          Mobile number
          <input
            name="phone"
            defaultValue={state.fields?.phone ?? prefill?.phone}
            type="tel"
            required
            autoComplete="tel"
            inputMode="tel"
            placeholder="0300 1234567"
            className={input}
          />
          <span className="text-xs text-neutral-500">
            We will call this number to confirm your order.
          </span>
        </label>
        <label className="block text-sm">
          City
          <input
            name="city"
            defaultValue={state.fields?.city ?? prefill?.city}
            required
            autoComplete="address-level2"
            className={input}
          />
        </label>
        <label className="block text-sm">
          Full address
          <textarea
            name="address"
            defaultValue={state.fields?.address ?? prefill?.address}
            required
            rows={3}
            autoComplete="street-address"
            className={input}
          />
        </label>
        <label className="block text-sm">
          Nearby landmark (optional)
          <input
            name="landmark"
            defaultValue={state.fields?.landmark ?? prefill?.landmark}
            className={input}
          />
        </label>
        <label className="block text-sm">
          Order notes (optional)
          <textarea
            name="notes"
            defaultValue={state.fields?.notes}
            rows={2}
            className={input}
          />
        </label>
      </div>
      <aside className="h-fit space-y-4 card">
        <h2 className="font-semibold">Order summary</h2>
        <ul className="space-y-1 text-sm">
          {quote.lines.map((l) => (
            <li key={l.variantId} className="flex justify-between gap-2">
              <span>
                {l.title}
                {l.variantLabel ? ` (${l.variantLabel})` : ""} × {l.quantity}
              </span>
            </li>
          ))}
        </ul>
        <div className="space-y-1">
          <div className="flex gap-2">
            <input
              value={code}
              onChange={(e) => {
                setCode(e.target.value);
                setApplied(null);
              }}
              placeholder="Discount code"
              aria-label="Discount code"
              className={input}
            />
            <button type="button" onClick={applyCoupon} className="btn">
              Apply
            </button>
          </div>
          {applied && (
            <p className="text-xs text-green-600">
              Code {applied.code} applied.
            </p>
          )}
          {couponMsg && (
            <p role="alert" className="text-xs text-red-600">
              {couponMsg}
            </p>
          )}
        </div>
        <Summary quote={quote} discount={applied?.discount ?? 0} />
        <p className="text-xs text-neutral-600">
          The total above includes shipping, with no other charges added by us.
          Pay cash when your order arrives. We will call you to confirm before
          dispatch.
        </p>
        {state.error && (
          <p role="alert" className="text-sm text-red-600">
            {state.error}
          </p>
        )}
        <label className="flex items-start gap-2 text-xs">
          <input
            type="checkbox"
            name="consent"
            required
            className="mt-0.5 h-4 w-4"
          />
          <span>
            I am 18 or older (or ordering with a parent or guardian&apos;s
            permission) and I accept the{" "}
            <Link href="/terms" className="underline">
              Terms
            </Link>{" "}
            and{" "}
            <Link href="/privacy" className="underline">
              Privacy Policy
            </Link>
            .
          </span>
        </label>
        <ProgressButton pendingLabel="Placing order…" className="w-full btn">
          Place order
        </ProgressButton>
      </aside>
    </form>
  );
}
