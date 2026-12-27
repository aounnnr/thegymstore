import "server-only";
import { randomUUID } from "node:crypto";
import { serviceClient } from "@/lib/supabase/service";
import type { ProductInput, VariantInput } from "./schemas";

export const IMAGE_BUCKET = "product-images";

export interface CategoryRow {
  id: string;
  name: string;
  slug: string;
  parent_id: string | null;
  sort_order: number;
  is_active: boolean;
  image_path: string | null;
}
export interface VariantRow {
  id: string;
  product_id: string;
  sku: string | null;
  options: Record<string, unknown>;
  selling_price: number;
  compare_at_price: number | null;
  supplier_cost: number | null;
  weight_grams: number | null;
  is_available: boolean;
  sort_order: number;
}
export interface ImageRow {
  id: string;
  product_id: string;
  storage_path: string;
  alt_text: string | null;
  sort_order: number;
}
export interface ProductRow extends ProductInput {
  id: string;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

function fail(error: { message: string; code?: string } | null): never {
  if (error?.code === "23505")
    throw new Error("That slug or SKU is already used. Choose another.");
  console.error("[database]", error?.code ?? "", error?.message ?? "");
  throw new Error(
    `Could not complete the request (${[error?.code, error?.message].filter(Boolean).join(": ") || "unknown error"})`,
  );
}

const db = () => serviceClient();

// ---- categories
export async function listCategories(): Promise<CategoryRow[]> {
  const { data, error } = await db()
    .from("categories")
    .select("*")
    .order("sort_order")
    .order("name");
  if (error) fail(error);
  return data as CategoryRow[];
}
export async function saveCategory(
  id: string | null,
  v: { name: string; slug: string; sort_order: number; is_active?: boolean },
) {
  const q = id
    ? db().from("categories").update(v).eq("id", id)
    : db().from("categories").insert(v);
  const { error } = await q;
  if (error) fail(error);
}
export async function setCategoryImage(id: string, file: File) {
  const ext =
    file.type === "image/png"
      ? "png"
      : file.type === "image/webp"
        ? "webp"
        : "jpg";
  const path = `categories/${id}/${randomUUID()}.${ext}`;
  const up = await db()
    .storage.from(IMAGE_BUCKET)
    .upload(path, file, { contentType: file.type, upsert: false });
  if (up.error) throw new Error("Image upload failed. Please try again.");
  const { data: old } = await db()
    .from("categories")
    .select("image_path")
    .eq("id", id)
    .maybeSingle();
  const { error } = await db()
    .from("categories")
    .update({ image_path: path })
    .eq("id", id);
  if (error) {
    await db().storage.from(IMAGE_BUCKET).remove([path]);
    fail(error);
  }
  const prev = (old as { image_path: string | null } | null)?.image_path;
  if (prev) await db().storage.from(IMAGE_BUCKET).remove([prev]);
}
export async function clearCategoryImage(id: string) {
  const { data } = await db()
    .from("categories")
    .select("image_path")
    .eq("id", id)
    .maybeSingle();
  const prev = (data as { image_path: string | null } | null)?.image_path;
  const { error } = await db()
    .from("categories")
    .update({ image_path: null })
    .eq("id", id);
  if (error) fail(error);
  if (prev) await db().storage.from(IMAGE_BUCKET).remove([prev]);
}
export async function deleteCategory(id: string) {
  const { data } = await db()
    .from("categories")
    .select("image_path")
    .eq("id", id)
    .maybeSingle();
  const prev = (data as { image_path: string | null } | null)?.image_path;
  if (prev) await db().storage.from(IMAGE_BUCKET).remove([prev]);
  const { error } = await db().from("categories").delete().eq("id", id);
  if (error) fail(error);
}

// ---- products
export async function listProducts(search?: string) {
  let q = db()
    .from("products")
    .select(
      "id,title,slug,status,category_id,updated_at,product_variants(selling_price,supplier_cost,is_available)",
    )
    .order("updated_at", { ascending: false })
    .limit(200);
  if (search) q = q.ilike("title", `%${search.replace(/[%_]/g, "")}%`);
  const { data, error } = await q;
  if (error) fail(error);
  return data as unknown as {
    id: string;
    title: string;
    slug: string;
    status: string;
    category_id: string | null;
    updated_at: string;
    product_variants: {
      selling_price: number;
      supplier_cost: number | null;
      is_available: boolean;
    }[];
  }[];
}
export async function getProduct(id: string) {
  const { data, error } = await db()
    .from("products")
    .select("*, product_variants(*), product_images(*)")
    .eq("id", id)
    .maybeSingle();
  if (error) fail(error);
  if (!data) return null;
  const p = data as unknown as ProductRow & {
    product_variants: VariantRow[];
    product_images: ImageRow[];
  };
  p.product_variants.sort((a, b) => a.sort_order - b.sort_order);
  p.product_images.sort((a, b) => a.sort_order - b.sort_order);
  return p;
}
export async function createProduct(v: ProductInput): Promise<string> {
  const { data, error } = await db()
    .from("products")
    .insert(v)
    .select("id")
    .single();
  if (error) fail(error);
  return (data as { id: string }).id;
}
export async function updateProduct(id: string, v: ProductInput) {
  const { error } = await db().from("products").update(v).eq("id", id);
  if (error) fail(error);
}
export async function setProductStatus(
  id: string,
  status: "draft" | "published" | "archived",
) {
  const { error } = await db().from("products").update({ status }).eq("id", id);
  if (error) fail(error);
}
export async function deleteProduct(id: string) {
  const imgs = await db()
    .from("product_images")
    .select("storage_path")
    .eq("product_id", id);
  const paths = (imgs.data ?? []).map(
    (i: { storage_path: string }) => i.storage_path,
  );
  if (paths.length) await db().storage.from(IMAGE_BUCKET).remove(paths);
  const { error } = await db().from("products").delete().eq("id", id);
  if (error) fail(error);
}

// ---- variants
export async function addVariant(productId: string, v: VariantInput) {
  const { error } = await db()
    .from("product_variants")
    .insert({ ...v, product_id: productId });
  if (error) fail(error);
}
export async function updateVariant(id: string, v: VariantInput) {
  const { error } = await db().from("product_variants").update(v).eq("id", id);
  if (error) fail(error);
}
export async function deleteVariant(id: string) {
  const { error } = await db().from("product_variants").delete().eq("id", id);
  if (error) fail(error);
}

// ---- images
export async function addImage(
  productId: string,
  file: File,
  alt: string | null,
) {
  const ext =
    file.type === "image/png"
      ? "png"
      : file.type === "image/webp"
        ? "webp"
        : "jpg";
  const path = `${productId}/${randomUUID()}.${ext}`;
  const up = await db()
    .storage.from(IMAGE_BUCKET)
    .upload(path, file, { contentType: file.type, upsert: false });
  if (up.error) throw new Error("Image upload failed. Please try again.");
  const { count } = await db()
    .from("product_images")
    .select("id", { count: "exact", head: true })
    .eq("product_id", productId);
  const { error } = await db()
    .from("product_images")
    .insert({
      product_id: productId,
      storage_path: path,
      alt_text: alt,
      sort_order: count ?? 0,
    });
  if (error) {
    await db().storage.from(IMAGE_BUCKET).remove([path]);
    fail(error);
  }
}
export async function deleteImage(id: string) {
  const { data } = await db()
    .from("product_images")
    .select("storage_path")
    .eq("id", id)
    .maybeSingle();
  const { error } = await db().from("product_images").delete().eq("id", id);
  if (error) fail(error);
  if (data)
    await db()
      .storage.from(IMAGE_BUCKET)
      .remove([(data as { storage_path: string }).storage_path]);
}

export { publicImageUrl } from "./public-urls";

export async function audit(
  action: string,
  entityType: string,
  entityId: string | null,
  metadata: Record<string, unknown> = {},
) {
  await db()
    .from("audit_logs")
    .insert({ action, entity_type: entityType, entity_id: entityId, metadata });
}
