"use server";
import type { FormState } from "@/components/action-form";
import { audit, run } from "@/modules/ops/run";
import { deleteReview, setReviewStatus } from "@/modules/ops/repository";

export async function reviewStatusAction(
  _p: FormState,
  fd: FormData,
): Promise<FormState> {
  return run(["/admin/reviews"], async () => {
    const id = String(fd.get("id"));
    const status = String(fd.get("status"));
    if (!["approved", "rejected", "pending"].includes(status))
      return { error: "Invalid status." };
    await setReviewStatus(id, status);
    await audit(`review.${status}`, "review", id);
    return { ok: "Saved." };
  });
}
export async function deleteReviewAction(
  _p: FormState,
  fd: FormData,
): Promise<FormState> {
  return run(["/admin/reviews"], async () => {
    const id = String(fd.get("id"));
    await deleteReview(id);
    await audit("review.delete", "review", id);
    return { ok: "Deleted." };
  });
}
