import "server-only";
import { publicClient } from "@/lib/supabase/public";
import { publicImageUrl } from "@/modules/catalog/public-urls";

export interface StoreCategory {
  id: string;
  name: string;
  slug: string;
}
export interface StoreProduct {
  id: string;
  title: string;
  slug: string;
  description: string;
  category_id: string | null;
  tags: string[];
  seo_title: string | null;
  meta_description: string | null;
  published_at: string;
  price_from: number | null;
  image: { url: string; alt: string | null } | null;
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
  };
}

export async function getCategories(): Promise<StoreCategory[]> {
  const { data } = await publicClient()
    .from("storefront_categories")
    .select("id,name,slug")
    .order("sort_order")
    .order("name");
  return (data ?? []) as StoreCategory[];
}

async function attachImages(
  rows: Omit<StoreProduct, "image">[],
): Promise<StoreProduct[]> {
  if (!rows.length) return [];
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
  return rows.map((r) => ({
    ...r,
    price_from: r.price_from === null ? null : Number(r.price_from),
    image: first.get(r.id) ?? null,
  }));
}

export async function listProducts(
  opts: { categoryId?: string; q?: string; sort?: string; limit?: number } = {},
): Promise<StoreProduct[]> {
  let q = publicClient()
    .from("storefront_products")
    .select(
      "id,title,slug,description,category_id,tags,seo_title,meta_description,published_at,price_from",
    );
  if (opts.categoryId) q = q.eq("category_id", opts.categoryId);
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
  return attachImages((data ?? []) as Omit<StoreProduct, "image">[]);
}

export async function getProductBySlug(slug: string) {
  const c = publicClient();
  const { data, error } = await c
    .from("storefront_products")
    .select(
      "id,title,slug,description,category_id,tags,seo_title,meta_description,published_at,price_from",
    )
    .eq("slug", slug)
    .maybeSingle();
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
