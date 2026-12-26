"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin/auth";
import type { FormState } from "@/components/action-form";
import { audit } from "@/modules/catalog/repository";
import {
  changeStatus,
  recordCall,
  updateFulfilment,
} from "@/modules/orders/admin-repository";

async function guarded(
  id: string,
  fn: () => Promise<FormState>,
): Promise<FormState> {
  await requireAdmin();
  try {
    const r = await fn();
    revalidatePath(`/admin/orders/${id}`);
    revalidatePath("/admin/orders");
    revalidatePath("/admin");
    return r;
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Something went wrong." };
  }
}
const note = (fd: FormData) =>
  String(fd.get("note") ?? "")
    .trim()
    .slice(0, 500) || null;

export async function recordCallAction(
  _p: FormState,
  fd: FormData,
): Promise<FormState> {
  const id = String(fd.get("id"));
  return guarded(id, async () => {
    await recordCall(id, String(fd.get("outcome")), note(fd));
    await audit("order.call", "order", id, {
      outcome: String(fd.get("outcome")),
    });
    return { ok: "Call recorded." };
  });
}

export async function changeStatusAction(
  _p: FormState,
  fd: FormData,
): Promise<FormState> {
  const id = String(fd.get("id"));
  return guarded(id, async () => {
    const to = String(fd.get("to"));
    await changeStatus(id, to, note(fd));
    await audit("order.status", "order", id, { to });
    return { ok: "Status updated." };
  });
}

const money = z
  .string()
  .trim()
  .transform((v) => (v === "" ? null : Number(v.replace(/,/g, ""))))
  .refine(
    (v) => v === null || (Number.isFinite(v) && v >= 0 && v < 10_000_000),
    "Enter a valid amount",
  );
const text = (n: number) =>
  z
    .string()
    .trim()
    .max(n)
    .transform((v) => v || null);
const fulfilmentSchema = z.object({
  supplier_order_reference: text(100),
  courier_name: text(100),
  tracking_number: text(100),
  tracking_url: text(500).refine(
    (v) => v === null || /^https?:\/\//i.test(v),
    "Tracking link must start with http:// or https://",
  ),
  actual_courier_cost: money,
  return_cost: money,
  other_cost: money,
});

export async function saveFulfilmentAction(
  _p: FormState,
  fd: FormData,
): Promise<FormState> {
  const id = String(fd.get("id"));
  return guarded(id, async () => {
    const parsed = fulfilmentSchema.safeParse(Object.fromEntries(fd));
    if (!parsed.success)
      return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
    await updateFulfilment(id, parsed.data);
    await audit("order.fulfilment", "order", id);
    return { ok: "Saved." };
  });
}
