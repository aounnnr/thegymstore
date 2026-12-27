"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin/auth";
import type { FormState } from "@/components/action-form";
import { checkImage } from "@/modules/catalog/helpers";
import { categorySchema, firstError } from "@/modules/catalog/schemas";
import {
  audit,
  clearCategoryImage,
  deleteCategory,
  saveCategory,
  setCategoryImage,
} from "@/modules/catalog/repository";

async function run(fn: () => Promise<FormState>): Promise<FormState> {
  await requireAdmin();
  try {
    const r = await fn();
    revalidatePath("/admin/categories");
    revalidatePath("/", "layout");
    return r;
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Something went wrong." };
  }
}

export async function saveCategoryAction(
  _p: FormState,
  fd: FormData,
): Promise<FormState> {
  return run(async () => {
    const parsed = categorySchema.safeParse(Object.fromEntries(fd));
    if (!parsed.success) return { error: firstError(parsed.error) };
    const id = String(fd.get("id") ?? "") || null;
    await saveCategory(id, {
      ...parsed.data,
      is_active: fd.get("is_active") === "on",
    });
    await audit(id ? "category.update" : "category.create", "category", id, {
      name: parsed.data.name,
    });
    return { ok: "Saved." };
  });
}

export async function deleteCategoryAction(
  _p: FormState,
  fd: FormData,
): Promise<FormState> {
  return run(async () => {
    const id = String(fd.get("id"));
    await deleteCategory(id);
    await audit("category.delete", "category", id);
    return { ok: "Deleted." };
  });
}

export async function uploadCategoryImageAction(
  _p: FormState,
  fd: FormData,
): Promise<FormState> {
  return run(async () => {
    const id = String(fd.get("id"));
    const file = fd.get("image");
    if (!(file instanceof File)) return { error: "Choose an image first." };
    const problem = checkImage(file);
    if (problem) return { error: problem };
    await setCategoryImage(id, file);
    await audit("category.image", "category", id);
    return { ok: "Image saved." };
  });
}

export async function removeCategoryImageAction(
  _p: FormState,
  fd: FormData,
): Promise<FormState> {
  return run(async () => {
    const id = String(fd.get("id"));
    await clearCategoryImage(id);
    await audit("category.image_remove", "category", id);
    return { ok: "Image removed." };
  });
}
