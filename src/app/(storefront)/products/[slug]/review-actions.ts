"use server";

import { revalidatePath } from "next/cache";
import { getCustomer } from "@/lib/customer";
import { reviewAccess } from "@/modules/reviews/eligibility";
import { serviceClient } from "@/lib/supabase/service";
import { rateLimit } from "@/modules/orders/customer-repository";
import {
  firstIssue,
  opsErrorMessage,
  reviewFormSchema as reviewSchema,
} from "@/modules/ops/schemas";

export type ReviewState = { error?: string; ok?: string };

export async function submitReviewAction(
  _p: ReviewState,
  fd: FormData,
): Promise<ReviewState> {
  const parsed = reviewSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  try {
    const customer = await getCustomer();
    if (!customer) return { error: "Please log in to write a review." };
    if (!(await rateLimit(`review:${customer.id}`, 3600, 10)))
      return { error: "Too many attempts. Please try again later." };
    // Eligibility is decided on the server from the customer's own delivered orders.
    const access = await reviewAccess(customer.id, parsed.data.product_id);
    if (access.state === "reviewed")
      return { error: "You have already reviewed this product." };
    if (access.state !== "can_review")
      return {
        error: "Only customers who received this product can review it.",
      };
    const { error } = await serviceClient().rpc("submit_review", {
      p_product_id: parsed.data.product_id,
      p_order_number: access.orderNumber,
      p_phone: access.phone,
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
