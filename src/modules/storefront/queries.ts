import { parseTiers, type Offers } from "@/modules/cart/pricing";
import "server-only";
import { publicClient } from "@/lib/supabase/public";
import { publicImageUrl } from "@/modules/catalog/public-urls";

export interface StoreCategory {
  id: string;
  name: string;
  slug: string;
  image_path: string | null;
}
export interface StoreProduct {
  id: string;
  title: string;
  slug: string;
  description: string;
  benefits?: string[];
  category_id: string | null;
  tags: string[];
  seo_title: string | null;
  meta_description: string | null;
  published_at: string;
  price_from: number | null;
  image: { url: string; alt: string | null } | null;
  /** Set only when the product has exactly one purchasable variant, so a card can add it directly. */
  quick_variant_id: string | null;
  /** Struck-through price of the cheapest available variant, when it is higher than the selling price. */
  compare_at_price: number | null;
}
export interface StoreVariant {
  id: string;
  options: Record<string, string>;
  selling_price: number;
  compare_at_price: number | null;
  is_available: boolean;
}
export interface StoreSettings {
  store_name: string;
  shipping_fee_enabled: boolean;
  shipping_fee_amount: number;
  announcement: string;
  offers: Offers;
  deliveryDays: { min: number; max: number };
  business: {
    name: string;
    address: string;
    phone: string;
    email: string;
    hours: string;
  };
}

export async function getSettings(): Promise<StoreSettings> {
  const { data } = await publicClient()
    .from("public_settings")
    .select("key,value");
  const m = new Map(
    (data ?? []).map((r: { key: string; value: unknown }) => [r.key, r.value]),
  );
  return {
    store_name:
      typeof m.get("store_name") === "string"
        ? (m.get("store_name") as string)
        : "TheGYMStore",
    shipping_fee_enabled: m.get("shipping_fee_enabled") === true,
    shipping_fee_amount: Number(m.get("shipping_fee_amount") ?? 0),
    announcement:
      typeof m.get("announcement_text") === "string"
        ? (m.get("announcement_text") as string).trim()
        : "",
    offers: {
      tiers: parseTiers(m.get("bundle_tiers")),
      freeShippingThreshold: Math.max(
        0,
        Number(m.get("free_shipping_threshold") ?? 0) || 0,
      ),
    },
    deliveryDays: {
      min: Math.max(0, Number(m.get("delivery_days_min") ?? 0) || 0),
      max: Math.max(0, Number(m.get("delivery_days_max") ?? 0) || 0),
    },
    business: {
      name: str(m.get("business_name")),
      address: str(m.get("business_address")),
      phone: str(m.get("business_phone")),
      email: str(m.get("business_email")),
      hours: str(m.get("business_hours")),
    },
  };
}

const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");

export interface StorePage {
  slug: string;
  title: string;
  body: string;
}
export async function getPages(): Promise<StorePage[]> {
  const { data } = await publicClient()
    .from("storefront_pages")
    .select("slug,title,body")
    .order("sort_order")
    .order("title");
  return (data ?? []) as StorePage[];
}
export async function getPage(slug: string): Promise<StorePage | null> {
  const { data } = await publicClient()
    .from("storefront_pages")
    .select("slug,title,body")
    .eq("slug", slug)
    .maybeSingle();
  return (data as StorePage | null) ?? null;
}

export interface StoreReview {
  id: string;
  customer_name: string;
  rating: number;
  body: string;
  created_at: string;
}
export async function getReviews(productId: string): Promise<StoreReview[]> {
  const { data } = await publicClient()
    .from("storefront_reviews")
    .select("id,customer_name,rating,body,created_at")
    .eq("product_id", productId)
    .order("created_at", { ascending: false })
    .limit(50);
  return (data ?? []) as StoreReview[];
}

export async function getCategories(): Promise<StoreCategory[]> {
  const { data } = await publicClient()
    .from("storefront_categories")
    .select("id,name,slug,image_path")
    .order("sort_order")
    .order("name");
  return (data ?? []) as StoreCategory[];
}

async function attachImages(
  rows: Omit<StoreProduct, "image" | "quick_variant_id" | "compare_at_price">[],
): Promise<StoreProduct[]> {
  if (!rows.length) return [];
  const ids = rows.map((r) => r.id);
  const { data: vdata } = await publicClient()
    .from("storefront_variants")
    .select(
      "id,product_id,selling_price,compare_at_price,is_available,sort_order",
    )
    .in("product_id", ids)
    .order("sort_order");
  const variants = new Map<
    string,
    { id: string; price: number; compare: number | null }[]
  >();
  for (const v of (vdata ?? []) as {
    id: string;
    product_id: string;
    selling_price: number;
    compare_at_price: number | null;
    is_available: boolean;
  }[]) {
    if (!v.is_available) continue;
    const list = variants.get(v.product_id) ?? [];
    list.push({
      id: v.id,
      price: Number(v.selling_price),
      compare: v.compare_at_price === null ? null : Number(v.compare_at_price),
    });
    variants.set(v.product_id, list);
  }
  const { data } = await publicClient()
    .from("storefront_images")
    .select("product_id,storage_path,alt_text,sort_order")
    .in(
      "product_id",
      rows.map((r) => r.id),
    )
    .order("sort_order");
  const first = new Map<string, { url: string; alt: string | null }>();
  for (const i of (data ?? []) as {
    product_id: string;
    storage_path: string;
    alt_text: string | null;
  }[]) {
    if (!first.has(i.product_id))
      first.set(i.product_id, {
        url: publicImageUrl(i.storage_path),
        alt: i.alt_text,
      });
  }
  return rows.map((r) => {
    const vs = variants.get(r.id) ?? [];
    const cheapest = vs.reduce<(typeof vs)[number] | null>(
      (a, v) => (a === null || v.price < a.price ? v : a),
      null,
    );
    return {
      ...r,
      price_from: r.price_from === null ? null : Number(r.price_from),
      image: first.get(r.id) ?? null,
      quick_variant_id: vs.length === 1 ? vs[0].id : null,
      compare_at_price:
        cheapest &&
        cheapest.compare !== null &&
        cheapest.compare > cheapest.price
          ? cheapest.compare
          : null,
    };
  });
}

export async function listProducts(
  opts: {
    categoryId?: string;
    q?: string;
    sort?: string;
    limit?: number;
    slugs?: string[];
  } = {},
): Promise<StoreProduct[]> {
  let q = publicClient()
    .from("storefront_products")
    .select(
      "id,title,slug,description,category_id,tags,seo_title,meta_description,published_at,price_from",
    );
  if (opts.categoryId) q = q.eq("category_id", opts.categoryId);
  if (opts.slugs) q = q.in("slug", opts.slugs);
  if (opts.q) q = q.ilike("title", `%${opts.q.replace(/[%_,()]/g, "")}%`);
  if (opts.sort === "price_asc")
    q = q.order("price_from", { ascending: true, nullsFirst: false });
  else if (opts.sort === "price_desc")
    q = q.order("price_from", { ascending: false, nullsFirst: false });
  else q = q.order("published_at", { ascending: false });
  const { data, error } = await q.limit(opts.limit ?? 48);
  if (error) {
    console.error("[database] products", error.code, error.message);
    throw new Error("Could not load products");
  }
  return attachImages(
    (data ?? []) as Omit<
      StoreProduct,
      "image" | "quick_variant_id" | "compare_at_price"
    >[],
  );
}

export async function getProductBySlug(slug: string) {
  const c = publicClient();
  const base =
    "id,title,slug,description,category_id,tags,seo_title,meta_description,published_at,price_from";
  const find = (cols: string) =>
    c.from("storefront_products").select(cols).eq("slug", slug).maybeSingle();
  let res = await find(`${base},benefits`);
  // Migration 0008 adds `benefits`; until the owner has run it, load the product without bullets.
  if (res.error?.code === "42703" || res.error?.code === "PGRST204")
    res = await find(base);
  const { error } = res;
  const data = res.data as unknown as StoreProduct | null;
  if (error) {
    console.error("[database] product", error.code, error.message);
    throw new Error("Could not load product");
  }
  if (!data) return null;
  const [v, i] = await Promise.all([
    c
      .from("storefront_variants")
      .select(
        "id,options,selling_price,compare_at_price,is_available,sort_order",
      )
      .eq("product_id", data.id)
      .order("sort_order"),
    c
      .from("storefront_images")
      .select("storage_path,alt_text,sort_order")
      .eq("product_id", data.id)
      .order("sort_order"),
  ]);
  return {
    product: data as Omit<StoreProduct, "image">,
    variants: ((v.data ?? []) as StoreVariant[]).map((x) => ({
      ...x,
      selling_price: Number(x.selling_price),
      compare_at_price:
        x.compare_at_price === null ? null : Number(x.compare_at_price),
    })),
    images: (
      (i.data ?? []) as { storage_path: string; alt_text: string | null }[]
    ).map((x) => ({ url: publicImageUrl(x.storage_path), alt: x.alt_text })),
  };
}

export async function listAllSlugs(): Promise<
  { slug: string; published_at: string }[]
> {
  const { data } = await publicClient()
    .from("storefront_products")
    .select("slug,published_at")
    .limit(5000);
  return (data ?? []) as { slug: string; published_at: string }[];
}
