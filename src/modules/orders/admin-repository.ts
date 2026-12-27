import "server-only";
import { serviceClient } from "@/lib/supabase/service";

export const STATUSES = [
  "pending_verification",
  "unverified",
  "confirmed",
  "submitted_to_supplier",
  "dispatched",
  "delivered",
  "cancelled",
  "refused",
  "returned",
] as const;
export type OrderStatus = (typeof STATUSES)[number];

export const STATUS_LABEL: Record<OrderStatus, string> = {
  pending_verification: "Pending call",
  unverified: "Unverified",
  confirmed: "Confirmed",
  submitted_to_supplier: "Sent to HHC",
  dispatched: "Dispatched",
  delivered: "Delivered",
  cancelled: "Cancelled",
  refused: "Refused",
  returned: "Returned",
};

/** Same rules as the database function; the database enforces them, this only decides which buttons to show. */
export const NEXT_STATUSES: Record<OrderStatus, OrderStatus[]> = {
  pending_verification: ["cancelled"],
  unverified: ["cancelled"],
  confirmed: ["submitted_to_supplier", "cancelled"],
  submitted_to_supplier: ["dispatched", "cancelled"],
  dispatched: ["delivered", "refused", "returned"],
  refused: ["returned"],
  delivered: ["returned"],
  cancelled: [],
  returned: [],
};

export interface OrderRow {
  id: string;
  order_number: string;
  status: OrderStatus;
  customer_name: string;
  customer_phone: string;
  city: string;
  address: string;
  landmark: string | null;
  notes: string | null;
  subtotal: number;
  shipping_fee_charged: number;
  total: number;
  confirmation_status: string;
  confirmed_at: string | null;
  confirmation_note: string | null;
  call_attempts: number;
  supplier_order_reference: string | null;
  courier_name: string | null;
  tracking_number: string | null;
  tracking_url: string | null;
  actual_courier_cost: number | null;
  return_cost: number | null;
  other_cost: number | null;
  cancel_reason: string | null;
  risk_flag: boolean;
  risk_reason: string | null;
  utm_source: string | null;
  utm_campaign: string | null;
  created_at: string;
}
export interface OrderItemRow {
  id: string;
  title_snapshot: string;
  variant_snapshot: string;
  quantity: number;
  unit_price: number;
  unit_supplier_cost: number | null;
  weight_grams: number | null;
}
export interface HistoryRow {
  id: string;
  from_status: string | null;
  to_status: string;
  note: string | null;
  created_at: string;
}

const db = () => serviceClient();
const fail = (
  m: string,
  err?: { code?: string; message?: string } | null,
): never => {
  console.error("[database]", m, err?.code ?? "", err?.message ?? "");
  throw new Error(
    err ? `${m} (${[err.code, err.message].filter(Boolean).join(": ")})` : m,
  );
};

export async function countByStatus(): Promise<Record<string, number>> {
  const { data, error } = await db().from("orders").select("status");
  if (error) fail("Could not load orders.", error);
  const out: Record<string, number> = {};
  for (const r of (data ?? []) as { status: string }[])
    out[r.status] = (out[r.status] ?? 0) + 1;
  return out;
}

export async function countCatalog(): Promise<{
  products: number;
  categories: number;
}> {
  const [p, c] = await Promise.all([
    db().from("products").select("id", { count: "exact", head: true }),
    db().from("categories").select("id", { count: "exact", head: true }),
  ]);
  if (p.error) fail("Could not load products.", p.error);
  if (c.error) fail("Could not load categories.", c.error);
  return { products: p.count ?? 0, categories: c.count ?? 0 };
}

export async function listOrders(f: {
  status?: string;
  q?: string;
  flagged?: boolean;
}) {
  let q = db()
    .from("orders")
    .select(
      "id,order_number,status,customer_name,customer_phone,city,total,risk_flag,call_attempts,created_at",
    )
    .order("created_at", { ascending: false })
    .limit(200);
  if (f.status && (STATUSES as readonly string[]).includes(f.status))
    q = q.eq("status", f.status);
  if (f.flagged) q = q.eq("risk_flag", true);
  if (f.q) {
    const t = f.q.replace(/[%_,()]/g, "").trim();
    if (t)
      q = q.or(
        `order_number.ilike.%${t}%,customer_phone.ilike.%${t}%,customer_name.ilike.%${t}%`,
      );
  }
  const { data, error } = await q;
  if (error) fail("Could not load orders.", error);
  return (data ?? []) as Pick<
    OrderRow,
    | "id"
    | "order_number"
    | "status"
    | "customer_name"
    | "customer_phone"
    | "city"
    | "total"
    | "risk_flag"
    | "call_attempts"
    | "created_at"
  >[];
}

export async function getOrder(id: string) {
  const [o, i, h] = await Promise.all([
    db().from("orders").select("*").eq("id", id).maybeSingle(),
    db()
      .from("order_items")
      .select("*")
      .eq("order_id", id)
      .order("title_snapshot"),
    db()
      .from("order_status_history")
      .select("*")
      .eq("order_id", id)
      .order("created_at"),
  ]);
  if (o.error || i.error || h.error)
    fail("Could not load the order.", o.error ?? i.error ?? h.error);
  if (!o.data) return null;
  return {
    order: o.data as OrderRow,
    items: (i.data ?? []) as OrderItemRow[],
    history: (h.data ?? []) as HistoryRow[],
  };
}

const ERRORS: Record<string, string> = {
  invalid_transition:
    "That status change is not allowed from the current status.",
  supplier_reference_required: "Enter and save the HHC order reference first.",
  courier_required: "Enter and save the courier name first.",
  cancel_reason_required: "Write a reason for cancelling.",
  order_not_found: "Order not found.",
  invalid_outcome: "Choose a call result.",
};
function dbError(message: string): never {
  const key = Object.keys(ERRORS).find((k) => message.includes(k));
  throw new Error(key ? ERRORS[key] : "Could not save. Please try again.");
}

export async function changeStatus(
  id: string,
  to: string,
  note: string | null,
) {
  const { error } = await db().rpc("change_order_status", {
    p_order_id: id,
    p_to: to,
    p_note: note,
  });
  if (error) dbError(error.message);
}
export async function recordCall(
  id: string,
  outcome: string,
  note: string | null,
) {
  const { error } = await db().rpc("record_call_outcome", {
    p_order_id: id,
    p_outcome: outcome,
    p_note: note,
  });
  if (error) dbError(error.message);
}
export async function updateFulfilment(
  id: string,
  v: Record<string, string | number | null>,
) {
  const { error } = await db().from("orders").update(v).eq("id", id);
  if (error) {
    if (error.code === "23505")
      throw new Error("That HHC reference is already used on another order.");
    throw new Error("Could not save. Please try again.");
  }
}
