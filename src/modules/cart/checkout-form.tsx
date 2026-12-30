"use client";

import { withNetworkGuard } from "@/lib/network-guard";
import Link from "next/link";
import { useActionState, useState } from "react";
import {
  couponPreviewAction,
  placeOrderAction,
  type CheckoutState,
} from "@/app/(storefront)/checkout/actions";
import { Field } from "@/components/field";
import { formatPhoneInput } from "@/lib/format";
import * as validators from "@/lib/validators";
import { Summary, useQuote } from "./cart-view";
import { ProgressButton } from "@/components/fx/progress-button";
import { attributionAllowed } from "@/modules/consent/consent";
import { UTM_KEY } from "./utm-capture";

const input = "w-full rounded border border-neutral-300 px-3 py-2";
type Draft = "name" | "phone" | "city" | "address" | "landmark" | "notes";
const EMPTY_DRAFT: Record<Draft, string> = {
  name: "",
  phone: "",
  city: "",
  address: "",
  landmark: "",
  notes: "",
};
const DRAFT_KEY = "checkout.draft.v1";

/** Keeps what the person typed if they press Back, refresh or leave and return (this tab only). */
function readDraft(): Partial<Record<Draft, string>> {
  try {
    return JSON.parse(window.sessionStorage.getItem(DRAFT_KEY) ?? "{}");
  } catch {
    return {};
  }
}
function writeDraft(d: Record<Draft, string>) {
  try {
    window.sessionStorage.setItem(DRAFT_KEY, JSON.stringify(d));
  } catch {
    /* storage blocked */
  }
}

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
    withNetworkGuard(placeOrderAction),
    {},
  );
  const [v, setV] = useState<Record<Draft, string>>(() => ({
    ...EMPTY_DRAFT,
    ...(prefill ?? {}),
    ...readDraft(),
    ...(state.fields ?? {}),
  }));
  const set = (k: Draft) => (val: string) => {
    setV((cur) => {
      const next = { ...cur, [k]: val };
      writeDraft(next);
      return next;
    });
  };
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
    const r = await couponPreviewAction(
      code,
      quote.subtotal - quote.bundleDiscount,
    );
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
        <Field
          name="name"
          label="Full name"
          value={v.name}
          onChange={set("name")}
          validate={validators.fullName}
          autoComplete="name"
        />
        <Field
          name="phone"
          label="Mobile number"
          value={v.phone}
          onChange={set("phone")}
          validate={validators.phone}
          format={formatPhoneInput}
          type="tel"
          autoComplete="tel"
          inputMode="tel"
          placeholder="0300 1234567"
          hint="We will call this number to confirm your order."
        />
        <Field
          name="city"
          label="City"
          value={v.city}
          onChange={set("city")}
          validate={validators.minLength(2, "Please enter your city.")}
          autoComplete="address-level2"
        />
        <Field
          name="address"
          label="Full address"
          value={v.address}
          onChange={set("address")}
          validate={validators.address}
          multiline
          autoComplete="street-address"
        />
        <details
          className="rounded border border-neutral-300 p-3 text-sm"
          open={Boolean(v.landmark || v.notes)}
        >
          <summary className="cursor-pointer font-medium">
            Add a landmark or order notes (optional)
          </summary>
          <div className="mt-3 space-y-3">
            <Field
              name="landmark"
              label="Nearby landmark"
              value={v.landmark}
              onChange={set("landmark")}
              optional
            />
            <Field
              name="notes"
              label="Order notes"
              value={v.notes}
              onChange={set("notes")}
              multiline
              rows={2}
              optional
            />
          </div>
        </details>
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
        <details
          className="space-y-1 text-sm"
          open={Boolean(applied || couponMsg)}
        >
          <summary className="cursor-pointer font-medium">
            Have a discount code?
          </summary>
          <div className="mt-2 flex gap-2">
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
        </details>
        <Summary quote={quote} discount={applied?.discount ?? 0} />
        {quote.delivery && (
          <p className="text-xs text-neutral-600">
            Estimated delivery: <strong>{quote.delivery}</strong>, after we
            confirm your order by phone.
          </p>
        )}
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
