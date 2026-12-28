"use server";
import type { FormState } from "@/components/action-form";
import { audit, run } from "@/modules/ops/run";
import { firstIssue, stockSchema } from "@/modules/ops/schemas";
import { saveStock } from "@/modules/ops/repository";

export async function saveStockAction(
  _p: FormState,
  fd: FormData,
): Promise<FormState> {
  return run(["/admin/inventory"], async () => {
    const parsed = stockSchema.safeParse(Object.fromEntries(fd));
    if (!parsed.success) return { error: firstIssue(parsed.error) };
    const id = String(fd.get("id"));
    await saveStock(id, {
      ...parsed.data,
      is_available: fd.get("is_available") === "on",
    });
    await audit("stock.update", "variant", id, parsed.data);
    return { ok: "Saved." };
  });
}
