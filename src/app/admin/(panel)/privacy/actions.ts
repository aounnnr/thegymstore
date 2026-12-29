"use server";
import type { FormState } from "@/components/action-form";
import { audit, run } from "@/modules/ops/run";
import { erasePerson, setDataRequestStatus } from "@/modules/ops/repository";

export async function eraseRequestAction(
  _p: FormState,
  fd: FormData,
): Promise<FormState> {
  return run(["/admin/privacy"], async () => {
    const id = String(fd.get("id"));
    const phone = String(fd.get("phone"));
    const email = String(fd.get("email") ?? "") || null;
    const r = await erasePerson(phone, email);
    await setDataRequestStatus(id, "done");
    await audit("privacy.erase", "data_request", id);
    return {
      ok: r.customerFound
        ? "Personal data removed."
        : "No customer found for that phone; account (if any) removed.",
    };
  });
}
export async function closeRequestAction(
  _p: FormState,
  fd: FormData,
): Promise<FormState> {
  return run(["/admin/privacy"], async () => {
    const id = String(fd.get("id"));
    const status = String(fd.get("status"));
    if (!["done", "rejected"].includes(status)) return { error: "Invalid." };
    await setDataRequestStatus(id, status);
    await audit(`privacy.${status}`, "data_request", id);
    return { ok: "Saved." };
  });
}
