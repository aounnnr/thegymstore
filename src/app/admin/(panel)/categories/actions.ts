"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin/auth";
import type { FormState } from "@/components/action-form";
import { categorySchema, firstError } from "@/modules/catalog/schemas";
import {
  audit,
  deleteCategory,
  saveCategory,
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
