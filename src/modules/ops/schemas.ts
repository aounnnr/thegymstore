import { z } from "zod";

const text = (max: number) => z.string().trim().max(max);
const optionalText = (max: number) =>
  text(max).transform((v) => (v === "" ? null : v));
const blankToNull = (v: unknown) =>
  v === "" || v === null || v === undefined ? null : v;

export const supplierSchema = z.object({
  name: text(100).min(2, "Supplier name is required."),
  phone: optionalText(40),
  notes: optionalText(1000),
});

export const couponSchema = z
  .object({
    code: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z0-9_-]{3,30}$/, "Code: 3-30 letters, numbers, - or _."),
    kind: z.enum(["percent", "fixed"]),
    value: z.coerce.number({ message: "Value must be a number." }).positive(),
    min_subtotal: z.coerce.number().min(0).default(0),
    max_uses: z.preprocess(
      blankToNull,
      z.coerce.number().int().positive().nullable(),
    ),
    expires_at: z.preprocess(
      blankToNull,
      z
        .string()
        .refine((v) => !Number.isNaN(Date.parse(v)), "Invalid expiry date.")
        .nullable(),
    ),
  })
  .refine((c) => c.kind !== "percent" || c.value <= 100, {
    message: "A percent discount cannot be more than 100.",
  })
  .refine((c) => c.kind !== "fixed" || Number.isInteger(c.value), {
    message: "A fixed discount must be a whole number of rupees.",
  });

export const stockSchema = z.object({
  stock_quantity: z.preprocess(
    blankToNull,
    z.coerce
      .number()
      .int("Stock must be a whole number.")
      .min(0, "Stock cannot be negative.")
      .max(1_000_000)
      .nullable(),
  ),
  low_stock_threshold: z.coerce.number().int().min(0).max(10000).default(3),
});

export const pageSchema = z.object({
  title: text(120).min(2, "Title is required."),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-]{2,60}$/, "Slug: 2-60 lowercase letters, numbers or -."),
  body: text(20000),
  sort_order: z.coerce.number().int().min(0).max(1000).default(0),
});

/** The review form: the buyer is identified by their signed-in account, not by typed-in details. */
export const reviewFormSchema = z.object({
  product_id: z.string().uuid(),
  rating: z.coerce.number().int().min(1).max(5),
  body: text(1000).min(5, "Please write at least a few words."),
});

export const reviewSchema = z.object({
  product_id: z.string().uuid(),
  order_number: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^GS-\d{3,9}$/, "Enter your order number, like GS-1001."),
  phone: z.string(),
  rating: z.coerce.number().int().min(1).max(5),
  body: text(1000).min(5, "Please write at least a few words."),
});

export const dataRequestSchema = z.object({
  kind: z.enum(["delete", "export"]),
  name: text(100).min(2, "Please enter your name."),
  phone: z.string(),
  email: z.preprocess(
    blankToNull,
    z
      .string()
      .trim()
      .toLowerCase()
      .max(254)
      .email("Enter a valid email.")
      .nullable(),
  ),
  note: optionalText(500),
});

export const customerNotesSchema = z.object({ notes: optionalText(2000) });

/** First readable validation message. */
export function firstIssue(e: z.ZodError): string {
  return e.issues[0]?.message ?? "Please check the form.";
}

export function opsErrorMessage(message: string): string {
  if (message.includes("duplicate") || message.includes("unique"))
    return "That name, code or slug is already in use.";
  if (message.includes("active_orders"))
    return "This customer still has an order in progress. Finish or cancel it first.";
  if (message.includes("review_exists"))
    return "You have already reviewed this product for that order.";
  if (message.includes("review_not_allowed"))
    return "We could not find a delivered order with those details that includes this product.";
  return "Something went wrong. Please try again.";
}
