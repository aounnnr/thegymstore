import "server-only";
import { serviceClient } from "@/lib/supabase/service";

export type ReviewAccess =
  | { state: "guest" }
  | { state: "not_buyer" }
  | { state: "reviewed" }
  | { state: "can_review"; orderNumber: string; phone: string };

/**
 * Decides who may write a review: only a signed-in customer with a delivered order
 * (placed while signed in) that contains this product, and no review yet for it.
 * Never matches guest orders to accounts by phone.
 */
export async function reviewAccess(
  userId: string | null,
  productId: string,
): Promise<ReviewAccess> {
  if (!userId) return { state: "guest" };
  const db = serviceClient();
  const { data: orders } = await db
    .from("orders")
    .select("id,order_number,customer_phone,order_items!inner(product_id)")
    .eq("user_id", userId)
    .eq("status", "delivered")
    .eq("order_items.product_id", productId)
    .order("created_at", { ascending: false });
  if (!orders?.length) return { state: "not_buyer" };
  const { data: done } = await db
    .from("reviews")
    .select("order_id")
    .eq("product_id", productId)
    .in(
      "order_id",
      orders.map((o) => o.id as string),
    );
  const used = new Set((done ?? []).map((r) => r.order_id as string));
  const open = orders.find((o) => !used.has(o.id as string));
  if (!open) return { state: "reviewed" };
  return {
    state: "can_review",
    orderNumber: open.order_number as string,
    phone: open.customer_phone as string,
  };
}
