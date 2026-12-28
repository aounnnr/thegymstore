"use server";

import { redirect } from "next/navigation";
import { getCustomer } from "@/lib/customer";
import { clientIp } from "@/lib/request-ip";
import { quoteCart } from "@/modules/cart/quote";
import type { Quote } from "@/modules/cart/cart";
import {
  checkoutSchema,
  orderErrorMessage,
  trackSchema,
} from "@/modules/orders/schemas";
import {
  placeOrder,
  previewCoupon,
  rateLimit,
  trackOrder,
  type TrackedOrder,
} from "@/modules/orders/customer-repository";

export async function quoteCartAction(lines: unknown): Promise<Quote | null> {
  try {
    return await quoteCart(lines);
  } catch {
    return null;
  }
}

export async function couponPreviewAction(
  code: string,
  subtotal: number,
): Promise<{ discount: number } | { error: string }> {
  const bad = { error: "That discount code is not valid for this order." };
  const c = String(code ?? "")
    .trim()
    .slice(0, 30);
  if (!c || !Number.isFinite(subtotal)) return bad;
  try {
    if (!(await rateLimit(`coupon:${await clientIp()}`, 900, 20)))
      return { error: "Too many attempts. Please try again in a few minutes." };
    const d = await previewCoupon(c, subtotal);
    return d === null ? bad : { discount: d };
  } catch {
    return { error: "Something went wrong. Please try again." };
  }
}

export type CheckoutFields = Partial<
  Record<"name" | "phone" | "city" | "address" | "landmark" | "notes", string>
>;
export type CheckoutState = { error?: string; fields?: CheckoutFields };

function keep(fd: FormData): CheckoutFields {
  const get = (k: string) => String(fd.get(k) ?? "").slice(0, 500);
  return {
    name: get("name"),
    phone: get("phone"),
    city: get("city"),
    address: get("address"),
    landmark: get("landmark"),
    notes: get("notes"),
  };
}

export async function placeOrderAction(
  _prev: CheckoutState,
  fd: FormData,
): Promise<CheckoutState> {
  const parsed = checkoutSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success)
    return {
      error: parsed.error.issues[0]?.message ?? "Please check your details.",
      fields: keep(fd),
    };
  const v = parsed.data;

  let orderNumber: string;
  try {
    if (!(await rateLimit(`checkout:${await clientIp()}`, 3600, 10))) {
      return {
        error:
          "Too many orders from this connection. Please try again later or call us.",
        fields: keep(fd),
      };
    }
    const customer = await getCustomer();
    const r = await placeOrder({
      userId: customer?.id ?? null,
      idempotencyKey: v.idempotency_key,
      name: v.name,
      phone: v.phone,
      city: v.city,
      address: v.address,
      landmark: v.landmark,
      notes: v.notes,
      coupon: v.coupon,
      items: v.cart.map((l) => ({
        variant_id: l.variantId,
        quantity: l.quantity,
      })),
      utm: {
        utm_source: v.utm_source,
        utm_medium: v.utm_medium,
        utm_campaign: v.utm_campaign,
      },
    });
    orderNumber = r.order_number;
  } catch (e) {
    return {
      error: orderErrorMessage(e instanceof Error ? e.message : ""),
      fields: keep(fd),
    };
  }
  redirect(`/order-placed?order=${encodeURIComponent(orderNumber)}`);
}

export type TrackState = {
  error?: string;
  order?: TrackedOrder;
  fields?: { order_number: string; phone: string };
};

export async function trackOrderAction(
  _prev: TrackState,
  fd: FormData,
): Promise<TrackState> {
  const parsed = trackSchema.safeParse(Object.fromEntries(fd));
  const fields = {
    order_number: String(fd.get("order_number") ?? "").slice(0, 20),
    phone: String(fd.get("phone") ?? "").slice(0, 30),
  };
  const notFound = {
    error:
      "We could not find an order with those details. Check the order number and phone number.",
    fields,
  };
  if (!parsed.success || !parsed.data.phone) return notFound;
  try {
    if (!(await rateLimit(`track:${await clientIp()}`, 900, 15)))
      return {
        error: "Too many attempts. Please wait a few minutes and try again.",
        fields,
      };
    const order = await trackOrder(parsed.data.order_number, parsed.data.phone);
    return order ? { order, fields } : notFound;
  } catch {
    return {
      error: "Something went wrong. Please try again in a few minutes.",
      fields,
    };
  }
}
