import { z } from "zod";
import { parseBenefits, parseOptions, parseTags, slugify } from "./helpers";

const text = (max: number) => z.string().trim().max(max);
// A missing optional field counts as empty, so a form may send only the fields it shows.
const lenient = (max: number) => text(max).default("");
const optText = (max: number) =>
  lenient(max).transform((v) => (v === "" ? null : v));
const money = z
  .string()
  .trim()
  .transform((v) => (v === "" ? null : Number(v.replace(/,/g, ""))))
  .refine(
    (v) => v === null || (Number.isFinite(v) && v >= 0 && v < 10_000_000),
    "Enter a valid amount",
  );

export const categorySchema = z
  .object({
    name: text(80).min(1, "Name is required"),
    slug: lenient(80),
    sort_order: z.coerce.number().int().min(0).max(9999).default(0),
  })
  .transform((v) => ({ ...v, slug: slugify(v.slug || v.name) }))
  .refine((v) => v.slug.length > 0, {
    message: "Name must contain letters or numbers",
    path: ["name"],
  });

export const productSchema = z
  .object({
    title: text(150).min(3, "Title needs at least 3 characters"),
    slug: lenient(80),
    description: lenient(10000),
    status: z.enum(["draft", "published", "archived"]),
    category_id: z
      .string()
      .uuid()
      .or(z.literal(""))
      .default("")
      .transform((v) => v || null),
    tags: z.string().default("").transform(parseTags),
    benefits: z.string().default("").transform(parseBenefits),
    seo_title: optText(70),
    meta_description: optText(170),
    supplier_name: optText(120),
    supplier_reference: optText(120),
    fulfillment_notes: optText(2000),
  })
  .transform((v) => ({ ...v, slug: slugify(v.slug || v.title) }))
  .refine((v) => v.slug.length > 0, {
    message: "Title must contain letters or numbers",
    path: ["title"],
  });

export const variantSchema = z
  .object({
    options: z.string().transform(parseOptions),
    sku: optText(60),
    selling_price: money.refine((v) => v !== null, "Selling price is required"),
    compare_at_price: money,
    supplier_cost: money,
    weight_grams: z
      .string()
      .trim()
      .transform((v) => (v === "" ? null : Number(v)))
      .refine(
        (v) => v === null || (Number.isInteger(v) && v >= 0 && v < 100000),
        "Enter weight in whole grams",
      ),
    is_available: z
      .string()
      .optional()
      .transform((v) => v === "on"),
  })
  .refine(
    (v) =>
      v.compare_at_price === null ||
      v.selling_price === null ||
      v.compare_at_price > v.selling_price,
    {
      message: "Compare-at price must be higher than the selling price",
      path: ["compare_at_price"],
    },
  );

export type ProductInput = z.output<typeof productSchema>;
export type VariantInput = z.output<typeof variantSchema>;

/** Turns a Zod failure into one readable sentence. */
export function firstError(e: z.ZodError): string {
  return e.issues[0]?.message ?? "Invalid input";
}
