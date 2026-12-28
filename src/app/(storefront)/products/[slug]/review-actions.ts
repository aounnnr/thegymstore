"use server";

import { revalidatePath } from "next/cache";
import { clientIp } from "@/lib/request-ip";
import { normalizePkPhone } from "@/lib/phone";
import { serviceClient } from "@/lib/supabase/service";
import { rateLimit } from "@/modules/orders/customer-repository";
import {
  firstIssue,
  opsErrorMessage,
  reviewSchema,
} from "@/modules/ops/schemas";

export type ReviewState = { error?: string; ok?: string };

export async function submitReviewAction(
  _p: ReviewState,
  fd: FormData,
): Promise<ReviewState> {
  const parsed = reviewSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const phone = normalizePkPhone(parsed.data.phone);
  if (!phone) return { error: "Enter the mobile number you ordered with." };
  try {
    if (!(await rateLimit(`review:${await clientIp()}`, 3600, 10)))
      return { error: "Too many attempts. Please try again later." };
    const { error } = await serviceClient().rpc("submit_review", {
      p_product_id: parsed.data.product_id,
      p_order_number: parsed.data.order_number,
      p_phone: phone,
      p_rating: parsed.data.rating,
      p_body: parsed.data.body,
    });
    if (error) return { error: opsErrorMessage(error.message) };
    revalidatePath("/products", "layout");
    return { ok: "Thank you! Your review will appear after we approve it." };
  } catch {
    return { error: "Something went wrong. Please try again." };
  }
}
