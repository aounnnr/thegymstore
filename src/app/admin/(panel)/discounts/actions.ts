"use server";
import type { FormState } from "@/components/action-form";
import { audit, run } from "@/modules/ops/run";
import { couponSchema, firstIssue } from "@/modules/ops/schemas";
import {
  createCoupon,
  deleteCoupon,
  setCouponActive,
} from "@/modules/ops/repository";

export async function createCouponAction(
  _p: FormState,
  fd: FormData,
): Promise<FormState> {
  return run(["/admin/discounts"], async () => {
    const parsed = couponSchema.safeParse(Object.fromEntries(fd));
    if (!parsed.success) return { error: firstIssue(parsed.error) };
    const v = parsed.data;
    await createCoupon({
      ...v,
      expires_at: v.expires_at
        ? new Date(`${v.expires_at}T23:59:59+05:00`).toISOString()
        : null,
    });
    await audit("coupon.create", "coupon", null, { code: v.code });
    return { ok: "Coupon created." };
  });
}
export async function toggleCouponAction(
  _p: FormState,
  fd: FormData,
): Promise<FormState> {
  return run(["/admin/discounts"], async () => {
    const id = String(fd.get("id"));
    await setCouponActive(id, fd.get("active") === "1");
    await audit("coupon.toggle", "coupon", id);
    return { ok: "Saved." };
  });
}
export async function deleteCouponAction(
  _p: FormState,
  fd: FormData,
): Promise<FormState> {
  return run(["/admin/discounts"], async () => {
    const id = String(fd.get("id"));
    await deleteCoupon(id);
    await audit("coupon.delete", "coupon", id);
    return { ok: "Deleted." };
  });
}
