"use server";
import type { FormState } from "@/components/action-form";
import { audit, run } from "@/modules/ops/run";
import { customerNotesSchema, firstIssue } from "@/modules/ops/schemas";
import { saveCustomerNotes } from "@/modules/ops/repository";

export async function saveCustomerNotesAction(
  _p: FormState,
  fd: FormData,
): Promise<FormState> {
  return run(["/admin/customers"], async () => {
    const parsed = customerNotesSchema.safeParse(Object.fromEntries(fd));
    if (!parsed.success) return { error: firstIssue(parsed.error) };
    const id = String(fd.get("id"));
    await saveCustomerNotes(id, parsed.data.notes);
    await audit("customer.notes", "customer", id);
    return { ok: "Saved." };
  });
}
