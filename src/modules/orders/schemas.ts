import { z } from "zod";
import { normalizePkPhone } from "@/lib/phone";
import { parseCart } from "@/modules/cart/cart";

/** Removes control and zero-width characters, normalises Unicode; emoji and any script are allowed. */
export const tidy = (v: string) =>
  v
    .normalize("NFC")

    .replace(
      /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2060\ufeff]/g,
      "",
    )
    .replace(/\s+/g, " ");
const clean = (max: number) => z.string().trim().max(max);

/** Form values as an object with every text value tidied (see tidy). */
export function tidyForm(fd: FormData): Record<string, unknown> {
  return Object.fromEntries(
    [...fd].map(([k, v]) => [k, typeof v === "string" ? tidy(v) : v]),
  );
}

export const checkoutSchema = z.object({
  consent: z.literal("on", {
    message:
      "Please tick the box to confirm you accept the Terms and Privacy Policy.",
  }),
  name: clean(100).min(2, "Please enter your full name."),
  phone: z.string().transform((v, ctx) => {
    const p = normalizePkPhone(v);
    if (!p)
      ctx.addIssue({
        code: "custom",
        message: "Enter a valid Pakistani mobile number, like 0300 1234567.",
      });
    return p ?? "";
  }),
  city: clean(80).min(2, "Please enter your city."),
  address: clean(400).min(5, "Please enter your full delivery address."),
  landmark: clean(200).optional().default(""),
  notes: clean(500).optional().default(""),
  idempotency_key: z.string().min(8).max(100),
  cart: z
    .string()
    .max(5000)
    .transform((v) => parseCart(v))
    .refine((c) => c.length > 0, "Your cart is empty."),
  coupon: clean(30).optional().default(""),
  utm_source: clean(100).optional().default(""),
  utm_medium: clean(100).optional().default(""),
  utm_campaign: clean(100).optional().default(""),
});

export const trackSchema = z.object({
  order_number: z
    .string()
    .trim()
    .min(4)
    .max(20)
    .transform((v) => v.toUpperCase()),
  phone: z.string().transform((v) => normalizePkPhone(v) ?? ""),
});

/** Maps database error codes to messages a customer can act on. */
export function orderErrorMessage(message: string): string {
  if (message.includes("item_unavailable"))
    return "Some items in your cart are no longer available. Please review your cart.";
  if (message.includes("invalid_quantity"))
    return "You can order up to 10 of each item.";
  if (message.includes("invalid_phone"))
    return "Enter a valid Pakistani mobile number, like 0300 1234567.";
  if (message.includes("invalid_coupon"))
    return "That discount code is not valid for this order. Remove it or check the code.";
  if (message.includes("empty_cart")) return "Your cart is empty.";
  return "We could not place your order. Please try again.";
}
