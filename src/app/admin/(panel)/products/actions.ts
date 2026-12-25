"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/admin/auth";
import { serviceClient } from "@/lib/supabase/service";
import type { FormState } from "@/components/action-form";
import { checkImage } from "@/modules/catalog/helpers";
import {
  firstError,
  productSchema,
  variantSchema,
} from "@/modules/catalog/schemas";
import * as repo from "@/modules/catalog/repository";
import { AiUnavailable } from "@/modules/ai/service";
import { suggestProductText } from "@/modules/ai/product-text";
import { loadAiConfig, logAiGeneration } from "@/modules/ai/config";

function refresh(id?: string) {
  if (id) revalidatePath(`/admin/products/${id}`);
  revalidatePath("/admin/products");
  revalidatePath("/", "layout");
}

async function guarded(fn: () => Promise<FormState>): Promise<FormState> {
  await requireAdmin();
  try {
    return await fn();
  } catch (e) {
    if (
      e &&
      typeof e === "object" &&
      "digest" in e &&
      String((e as { digest: unknown }).digest).startsWith("NEXT_REDIRECT")
    )
      throw e;
    return { error: e instanceof Error ? e.message : "Something went wrong." };
  }
}

export async function createProductAction(
  _p: FormState,
  fd: FormData,
): Promise<FormState> {
  return guarded(async () => {
    const parsed = productSchema.safeParse({
      ...Object.fromEntries(fd),
      status: "draft",
    });
    if (!parsed.success) return { error: firstError(parsed.error) };
    const id = await repo.createProduct(parsed.data);
    await repo.audit("product.create", "product", id, {
      title: parsed.data.title,
    });
    refresh();
    redirect(`/admin/products/${id}`);
  });
}

export async function updateProductAction(
  _p: FormState,
  fd: FormData,
): Promise<FormState> {
  return guarded(async () => {
    const id = String(fd.get("id"));
    const parsed = productSchema.safeParse(Object.fromEntries(fd));
    if (!parsed.success) return { error: firstError(parsed.error) };
    if (parsed.data.status === "published") {
      const p = await repo.getProduct(id);
      if (!p?.product_variants.some((v) => v.is_available))
        return {
          error:
            "Add at least one available variant (with a price) before publishing.",
        };
    }
    await repo.updateProduct(id, parsed.data);
    await repo.audit("product.update", "product", id, {
      status: parsed.data.status,
    });
    refresh(id);
    return { ok: "Saved." };
  });
}

export async function deleteProductAction(
  _p: FormState,
  fd: FormData,
): Promise<FormState> {
  return guarded(async () => {
    const id = String(fd.get("id"));
    await repo.deleteProduct(id);
    await repo.audit("product.delete", "product", id);
    refresh();
    redirect("/admin/products");
  });
}

export async function saveVariantAction(
  _p: FormState,
  fd: FormData,
): Promise<FormState> {
  return guarded(async () => {
    const parsed = variantSchema.safeParse(Object.fromEntries(fd));
    if (!parsed.success) return { error: firstError(parsed.error) };
    const productId = String(fd.get("product_id"));
    const variantId = String(fd.get("variant_id") ?? "");
    if (variantId) await repo.updateVariant(variantId, parsed.data);
    else await repo.addVariant(productId, parsed.data);
    await repo.audit(
      variantId ? "variant.update" : "variant.create",
      "product",
      productId,
    );
    refresh(productId);
    return { ok: "Saved." };
  });
}

export async function deleteVariantAction(
  _p: FormState,
  fd: FormData,
): Promise<FormState> {
  return guarded(async () => {
    await repo.deleteVariant(String(fd.get("variant_id")));
    const productId = String(fd.get("product_id"));
    await repo.audit("variant.delete", "product", productId);
    refresh(productId);
    return { ok: "Deleted." };
  });
}

export async function uploadImageAction(
  _p: FormState,
  fd: FormData,
): Promise<FormState> {
  return guarded(async () => {
    const productId = String(fd.get("product_id"));
    const file = fd.get("image");
    if (!(file instanceof File)) return { error: "Choose an image first." };
    const problem = checkImage(file);
    if (problem) return { error: problem };
    await repo.addImage(
      productId,
      file,
      String(fd.get("alt_text") ?? "").trim() || null,
    );
    await repo.audit("image.add", "product", productId);
    refresh(productId);
    return { ok: "Image added." };
  });
}

export async function deleteImageAction(
  _p: FormState,
  fd: FormData,
): Promise<FormState> {
  return guarded(async () => {
    const productId = String(fd.get("product_id"));
    await repo.deleteImage(String(fd.get("image_id")));
    await repo.audit("image.delete", "product", productId);
    refresh(productId);
    return { ok: "Removed." };
  });
}

export type Suggestion =
  | { titles: string[]; meta_description: string; provider: string }
  | { error: string };

/** AI suggestions only. Nothing is saved until the admin applies and saves them. */
export async function suggestTextAction(
  productId: string,
): Promise<Suggestion> {
  await requireAdmin();
  try {
    const { data: allowed, error } = await serviceClient().rpc(
      "rate_limit_hit",
      { p_key: "ai:admin", p_window_seconds: 3600, p_max: 60 },
    );
    if (error) throw error;
    if (allowed !== true)
      return {
        error:
          "AI request limit reached for this hour. Please try again later.",
      };

    const p = await repo.getProduct(productId);
    if (!p) return { error: "Product not found." };
    const category = p.category_id
      ? (await repo.listCategories()).find((c) => c.id === p.category_id)?.name
      : undefined;
    const r = await suggestProductText(
      {
        title: p.title,
        category,
        tags: p.tags,
        description: p.description,
        productId,
      },
      { config: await loadAiConfig(), log: logAiGeneration },
    );
    return {
      titles: r.titles,
      meta_description: r.meta_description,
      provider: r.provider,
    };
  } catch (e) {
    if (e instanceof AiUnavailable) return { error: e.userMessage };
    return { error: "Something went wrong. Please try again in 5 minutes." };
  }
}
