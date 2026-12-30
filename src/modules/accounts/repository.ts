import "server-only";
import { customerClient } from "@/lib/supabase/server";
import { serviceClient } from "@/lib/supabase/service";
import { MAX_ADDRESSES } from "./schemas";

export interface Profile {
  full_name: string | null;
  phone: string | null;
}
export interface Address {
  id: string;
  label: string | null;
  city: string;
  address: string;
  landmark: string | null;
  is_default: boolean;
}

const fail = (
  what: string,
  e?: { code?: string; message?: string } | null,
): never => {
  console.error("[database] account", what, e?.code ?? "", e?.message ?? "");
  throw new Error("Could not save. Please try again.");
};

// Profile and addresses go through the customer's own session, so row level security applies.
export async function getProfile(): Promise<Profile | null> {
  const { data } = await (
    await customerClient()
  )
    .from("customer_profiles")
    .select("full_name,phone")
    .maybeSingle();
  return (data as Profile | null) ?? null;
}
export async function saveProfile(
  userId: string,
  v: { full_name: string; phone: string | null },
) {
  const { error } = await (
    await customerClient()
  )
    .from("customer_profiles")
    .upsert({ user_id: userId, ...v }, { onConflict: "user_id" });
  if (error) fail("profile", error);
}
export async function listAddresses(): Promise<Address[]> {
  const { data } = await (
    await customerClient()
  )
    .from("customer_addresses")
    .select("id,label,city,address,landmark,is_default")
    .order("is_default", { ascending: false })
    .order("created_at");
  return (data ?? []) as Address[];
}
export async function saveAddress(
  userId: string,
  id: string | null,
  v: {
    label: string | null;
    city: string;
    address: string;
    landmark: string | null;
    is_default: boolean;
  },
) {
  const db = await customerClient();
  let makeDefault = v.is_default;
  if (!id) {
    const { count } = await db
      .from("customer_addresses")
      .select("id", { count: "exact", head: true });
    if ((count ?? 0) >= MAX_ADDRESSES)
      throw new Error(
        `You can save up to ${MAX_ADDRESSES} addresses. Delete one first.`,
      );
    if ((count ?? 0) === 0) makeDefault = true;
  }
  if (makeDefault) {
    const r = await db
      .from("customer_addresses")
      .update({ is_default: false })
      .eq("user_id", userId);
    if (r.error) fail("address-default", r.error);
  }
  const row = { ...v, is_default: makeDefault };
  const { error } = id
    ? await db.from("customer_addresses").update(row).eq("id", id)
    : await db.from("customer_addresses").insert({ ...row, user_id: userId });
  if (error) fail("address", error);
}
export async function deleteAddress(id: string) {
  const { error } = await (
    await customerClient()
  )
    .from("customer_addresses")
    .delete()
    .eq("id", id);
  if (error) fail("address-delete", error);
}

// Orders carry supplier costs, so they are read by the server, with explicit safe columns,
// and only for the verified signed-in customer.
export interface MyOrderSummary {
  order_number: string;
  status: string;
  total: number;
  created_at: string;
}
export async function listMyOrders(userId: string): Promise<MyOrderSummary[]> {
  const { data, error } = await serviceClient()
    .from("orders")
    .select("order_number,status,total,created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) fail("orders", error);
  return (data ?? []) as MyOrderSummary[];
}
export interface MyOrder extends MyOrderSummary {
  subtotal: number;
  shipping_fee_charged: number;
  city: string;
  address: string;
  courier_name: string | null;
  tracking_number: string | null;
  tracking_url: string | null;
  items: {
    title_snapshot: string;
    variant_snapshot: string;
    quantity: number;
    unit_price: number;
  }[];
  history: { to_status: string; created_at: string }[];
}
export async function getMyOrder(
  userId: string,
  orderNumber: string,
): Promise<MyOrder | null> {
  const db = serviceClient();
  const { data: o } = await db
    .from("orders")
    .select(
      "id,order_number,status,total,subtotal,shipping_fee_charged,city,address,courier_name,tracking_number,tracking_url,created_at",
    )
    .eq("user_id", userId)
    .eq("order_number", orderNumber)
    .maybeSingle();
  if (!o) return null;
  const { id, ...order } = o as { id: string } & Omit<
    MyOrder,
    "items" | "history"
  >;
  const [items, history] = await Promise.all([
    db
      .from("order_items")
      .select("title_snapshot,variant_snapshot,quantity,unit_price")
      .eq("order_id", id)
      .order("title_snapshot"),
    db
      .from("order_status_history")
      .select("to_status,from_status,created_at")
      .eq("order_id", id)
      .order("created_at"),
  ]);
  return {
    ...order,
    items: (items.data ?? []) as MyOrder["items"],
    history: (
      (history.data ?? []) as {
        to_status: string;
        from_status: string | null;
        created_at: string;
      }[]
    )
      .filter((h) => h.from_status !== h.to_status)
      .map((h) => ({ to_status: h.to_status, created_at: h.created_at })),
  };
}

export interface MyReview {
  id: string;
  rating: number;
  body: string;
  status: "pending" | "approved" | "rejected";
  created_at: string;
  product_title: string;
  product_slug: string;
}
/** Reviews written for this customer's own orders, with their approval status. */
export async function listMyReviews(userId: string): Promise<MyReview[]> {
  const db = serviceClient();
  const { data: orders, error } = await db
    .from("orders")
    .select("id")
    .eq("user_id", userId);
  if (error) fail("orders", error);
  const ids = (orders ?? []).map((o) => o.id as string);
  if (ids.length === 0) return [];
  const { data, error: e2 } = await db
    .from("reviews")
    .select("id,rating,body,status,created_at,products(title,slug)")
    .in("order_id", ids)
    .order("created_at", { ascending: false })
    .limit(50);
  if (e2) fail("reviews", e2);
  return (data ?? []).map((r) => {
    const p = (Array.isArray(r.products) ? r.products[0] : r.products) as {
      title: string;
      slug: string;
    } | null;
    return {
      id: r.id as string,
      rating: r.rating as number,
      body: r.body as string,
      status: r.status as MyReview["status"],
      created_at: r.created_at as string,
      product_title: p?.title ?? "Product",
      product_slug: p?.slug ?? "",
    };
  });
}
