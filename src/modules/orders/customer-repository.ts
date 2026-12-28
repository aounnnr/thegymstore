import "server-only";
import { serviceClient } from "@/lib/supabase/service";

export interface PlaceOrderInput {
  idempotencyKey: string;
  name: string;
  phone: string;
  city: string;
  address: string;
  landmark: string;
  notes: string;
  items: { variant_id: string; quantity: number }[];
  utm: Record<string, string>;
  userId?: string | null;
  coupon?: string;
}

export async function rateLimit(
  key: string,
  windowSeconds: number,
  max: number,
): Promise<boolean> {
  const { data, error } = await serviceClient().rpc("rate_limit_hit", {
    p_key: key,
    p_window_seconds: windowSeconds,
    p_max: max,
  });
  if (error) throw error;
  return data === true;
}

export async function placeOrder(
  i: PlaceOrderInput,
): Promise<{ order_number: string; total: number; created: boolean }> {
  const { data, error } = await serviceClient().rpc("create_order", {
    p_idempotency_key: i.idempotencyKey,
    p_user_id: i.userId ?? null,
    p_name: i.name,
    p_phone: i.phone,
    p_city: i.city,
    p_address: i.address,
    p_landmark: i.landmark,
    p_notes: i.notes,
    p_items: i.items,
    p_utm: i.utm,
    p_coupon: i.coupon || null,
  });
  if (error) throw new Error(error.message);
  return data as { order_number: string; total: number; created: boolean };
}

export async function previewCoupon(
  code: string,
  subtotal: number,
): Promise<number | null> {
  const { data, error } = await serviceClient().rpc("preview_coupon", {
    p_code: code,
    p_subtotal: subtotal,
  });
  if (error) throw new Error(error.message);
  return data === null || data === undefined ? null : Number(data);
}

export interface TrackedOrder {
  order_number: string;
  status: string;
  placed_at: string;
  subtotal: number;
  discount?: number;
  shipping_fee: number;
  total: number;
  city: string;
  courier_name: string | null;
  tracking_number: string | null;
  tracking_url: string | null;
  items: {
    title: string;
    variant: string;
    quantity: number;
    unit_price: number;
  }[];
  history: { status: string; at: string }[];
}

export async function trackOrder(
  orderNumber: string,
  phone: string,
): Promise<TrackedOrder | null> {
  const { data, error } = await serviceClient().rpc("track_order", {
    p_order_number: orderNumber,
    p_phone: phone,
  });
  if (error) throw new Error(error.message);
  return (data as TrackedOrder | null) ?? null;
}
