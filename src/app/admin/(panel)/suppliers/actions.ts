"use server";
import type { FormState } from "@/components/action-form";
import { audit, run } from "@/modules/ops/run";
import { firstIssue, supplierSchema } from "@/modules/ops/schemas";
import {
  assignSupplier,
  deleteSupplier,
  saveSupplier,
} from "@/modules/ops/repository";

export async function saveSupplierAction(
  _p: FormState,
  fd: FormData,
): Promise<FormState> {
  return run(["/admin/suppliers"], async () => {
    const parsed = supplierSchema.safeParse(Object.fromEntries(fd));
    if (!parsed.success) return { error: firstIssue(parsed.error) };
    const id = String(fd.get("id") ?? "") || null;
    await saveSupplier(
      id,
      parsed.data,
      id ? fd.get("is_active") === "on" : true,
    );
    await audit(id ? "supplier.update" : "supplier.create", "supplier", id, {
      name: parsed.data.name,
    });
    return { ok: "Saved." };
  });
}
export async function deleteSupplierAction(
  _p: FormState,
  fd: FormData,
): Promise<FormState> {
  return run(["/admin/suppliers"], async () => {
    const id = String(fd.get("id"));
    await deleteSupplier(id);
    await audit("supplier.delete", "supplier", id);
    return { ok: "Deleted." };
  });
}
export async function assignSupplierAction(
  _p: FormState,
  fd: FormData,
): Promise<FormState> {
  return run(["/admin/suppliers"], async () => {
    const productId = String(fd.get("product_id") ?? "");
    const supplierId = String(fd.get("supplier_id") ?? "") || null;
    if (!productId) return { error: "Choose a product." };
    await assignSupplier(productId, supplierId);
    await audit("supplier.assign", "product", productId, { supplierId });
    return { ok: "Saved." };
  });
}
