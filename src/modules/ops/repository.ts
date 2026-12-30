import "server-only";
import { serviceClient } from "@/lib/supabase/service";
import { analyze, type AnalyticsLine, type AnalyticsOrder } from "./analytics";
import { periods, type Range } from "@/modules/orders/dashboard";

const db = () => serviceClient();
function fail(message: string, error?: { message: string }): never {
  if (error) console.error(message, error.message);
  throw new Error(error?.message ?? message);
}
const ok = (error: { message: string } | null) => {
  if (error) fail("db", error);
};

// ------------------------------------------------------------ customers
export interface CustomerRow {
  id: string;
  phone: string;
  name: string | null;
  notes: string | null;
  created_at: string;
  orders: number;
  delivered: number;
  failed: number;
  spent: number;
  last_order: string | null;
}

export async function listCustomers(search?: string): Promise<CustomerRow[]> {
  let q = db()
    .from("customers")
    .select("id,phone,name,notes,created_at")
    .order("created_at", { ascending: false })
    .limit(500);
  if (search) {
    const s = search.replace(/[%_,()]/g, "");
    q = q.or(`name.ilike.%${s}%,phone.ilike.%${s}%`);
  }
  const { data, error } = await q;
  if (error) fail("Could not load customers.", error);
  const rows = (data ?? []) as Omit<
    CustomerRow,
    "orders" | "delivered" | "failed" | "spent" | "last_order"
  >[];
  if (!rows.length) return [];
  const { data: os, error: e2 } = await db()
    .from("orders")
    .select("customer_id,status,total,created_at")
    .in(
      "customer_id",
      rows.map((r) => r.id),
    )
    .limit(20000);
  if (e2) fail("Could not load customer orders.", e2);
  const agg = new Map<string, Omit<CustomerRow, keyof (typeof rows)[number]>>();
  for (const o of (os ?? []) as {
    customer_id: string;
    status: string;
    total: number | string;
    created_at: string;
  }[]) {
    const a = agg.get(o.customer_id) ?? {
      orders: 0,
      delivered: 0,
      failed: 0,
      spent: 0,
      last_order: null as string | null,
    };
    a.orders += 1;
    if (o.status === "delivered") {
      a.delivered += 1;
      a.spent += Number(o.total);
    }
    if (o.status === "refused" || o.status === "returned") a.failed += 1;
    if (!a.last_order || o.created_at > a.last_order)
      a.last_order = o.created_at;
    agg.set(o.customer_id, a);
  }
  return rows.map((r) => ({
    ...r,
    ...(agg.get(r.id) ?? {
      orders: 0,
      delivered: 0,
      failed: 0,
      spent: 0,
      last_order: null,
    }),
  }));
}

export async function getCustomer(id: string) {
  const { data, error } = await db()
    .from("customers")
    .select("id,phone,name,notes,created_at")
    .eq("id", id)
    .maybeSingle();
  if (error) fail("Could not load the customer.", error);
  if (!data) return null;
  const { data: os, error: e2 } = await db()
    .from("orders")
    .select("id,order_number,status,total,city,created_at")
    .eq("customer_id", id)
    .order("created_at", { ascending: false })
    .limit(100);
  if (e2) fail("Could not load orders.", e2);
  return {
    customer: data as {
      id: string;
      phone: string;
      name: string | null;
      notes: string | null;
      created_at: string;
    },
    orders: (os ?? []) as {
      id: string;
      order_number: string;
      status: string;
      total: number;
      city: string;
      created_at: string;
    }[],
  };
}

export async function saveCustomerNotes(id: string, notes: string | null) {
  ok((await db().from("customers").update({ notes }).eq("id", id)).error);
}

// ------------------------------------------------------------ suppliers
export interface SupplierRow {
  id: string;
  name: string;
  phone: string | null;
  notes: string | null;
  is_active: boolean;
  products: number;
}

export async function listSuppliers(): Promise<SupplierRow[]> {
  const [{ data, error }, { data: ps, error: e2 }] = await Promise.all([
    db()
      .from("suppliers")
      .select("id,name,phone,notes,is_active")
      .order("name"),
    db().from("products").select("supplier_id").not("supplier_id", "is", null),
  ]);
  if (error) fail("Could not load suppliers.", error);
  if (e2) fail("Could not load products.", e2);
  const counts = new Map<string, number>();
  for (const p of (ps ?? []) as { supplier_id: string }[])
    counts.set(p.supplier_id, (counts.get(p.supplier_id) ?? 0) + 1);
  return ((data ?? []) as Omit<SupplierRow, "products">[]).map((s) => ({
    ...s,
    products: counts.get(s.id) ?? 0,
  }));
}

export async function saveSupplier(
  id: string | null,
  v: { name: string; phone: string | null; notes: string | null },
  is_active = true,
) {
  const row = { ...v, is_active };
  ok(
    (id
      ? await db().from("suppliers").update(row).eq("id", id)
      : await db().from("suppliers").insert(row)
    ).error,
  );
}
export async function deleteSupplier(id: string) {
  ok((await db().from("suppliers").delete().eq("id", id)).error);
}
export async function assignSupplier(
  productId: string,
  supplierId: string | null,
) {
  ok(
    (
      await db()
        .from("products")
        .update({ supplier_id: supplierId })
        .eq("id", productId)
    ).error,
  );
}
export async function listProductSupplier() {
  const { data, error } = await db()
    .from("products")
    .select("id,title,supplier_id")
    .order("title")
    .limit(500);
  if (error) fail("Could not load products.", error);
  return (data ?? []) as {
    id: string;
    title: string;
    supplier_id: string | null;
  }[];
}

// ------------------------------------------------------------ inventory
export interface StockRow {
  id: string;
  product: string;
  options: Record<string, string>;
  is_available: boolean;
  stock_quantity: number | null;
  low_stock_threshold: number;
}
export async function listStock(): Promise<StockRow[]> {
  const { data, error } = await db()
    .from("product_variants")
    .select(
      "id,options,is_available,stock_quantity,low_stock_threshold,products(title)",
    )
    .limit(1000);
  if (error) fail("Could not load stock.", error);
  return (
    (data ?? []) as unknown as (Omit<StockRow, "product"> & {
      products: { title: string } | { title: string }[] | null;
    })[]
  )
    .map(({ products, ...r }) => ({
      ...r,
      product: Array.isArray(products)
        ? (products[0]?.title ?? "")
        : (products?.title ?? ""),
    }))
    .sort((a, b) => a.product.localeCompare(b.product));
}
export async function saveStock(
  id: string,
  v: {
    stock_quantity: number | null;
    low_stock_threshold: number;
    is_available: boolean;
  },
) {
  ok((await db().from("product_variants").update(v).eq("id", id)).error);
}

// ------------------------------------------------------------ coupons
export interface CouponRow {
  id: string;
  code: string;
  kind: "percent" | "fixed";
  value: number;
  min_subtotal: number;
  max_uses: number | null;
  used_count: number;
  expires_at: string | null;
  is_active: boolean;
}
export async function listCoupons(): Promise<CouponRow[]> {
  const { data, error } = await db()
    .from("coupons")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) fail("Could not load coupons.", error);
  return ((data ?? []) as CouponRow[]).map((c) => ({
    ...c,
    value: Number(c.value),
    min_subtotal: Number(c.min_subtotal),
  }));
}
export async function createCoupon(v: {
  code: string;
  kind: string;
  value: number;
  min_subtotal: number;
  max_uses: number | null;
  expires_at: string | null;
}) {
  ok((await db().from("coupons").insert(v)).error);
}
export async function setCouponActive(id: string, is_active: boolean) {
  ok((await db().from("coupons").update({ is_active }).eq("id", id)).error);
}
export async function deleteCoupon(id: string) {
  ok((await db().from("coupons").delete().eq("id", id)).error);
}

// ------------------------------------------------------------ reviews
export interface ReviewRow {
  id: string;
  rating: number;
  body: string;
  customer_name: string;
  status: string;
  created_at: string;
  product: string;
}
export async function listReviews(status?: string): Promise<ReviewRow[]> {
  let q = db()
    .from("reviews")
    .select("id,rating,body,customer_name,status,created_at,products(title)")
    .order("created_at", { ascending: false })
    .limit(300);
  if (status) q = q.eq("status", status);
  const { data, error } = await q;
  if (error) fail("Could not load reviews.", error);
  return (
    (data ?? []) as unknown as (Omit<ReviewRow, "product"> & {
      products: { title: string } | { title: string }[] | null;
    })[]
  ).map(({ products, ...r }) => ({
    ...r,
    product: Array.isArray(products)
      ? (products[0]?.title ?? "")
      : (products?.title ?? ""),
  }));
}
export async function setReviewStatus(id: string, status: string) {
  ok((await db().from("reviews").update({ status }).eq("id", id)).error);
}
export async function deleteReview(id: string) {
  ok((await db().from("reviews").delete().eq("id", id)).error);
}

// ------------------------------------------------------------ content
export interface PageRow {
  id: string;
  slug: string;
  title: string;
  body: string;
  is_published: boolean;
  sort_order: number;
}
export async function listPages(): Promise<PageRow[]> {
  const { data, error } = await db()
    .from("content_pages")
    .select("id,slug,title,body,is_published,sort_order")
    .order("sort_order")
    .order("title");
  if (error) fail("Could not load pages.", error);
  return (data ?? []) as PageRow[];
}
export async function savePage(
  id: string | null,
  v: { title: string; slug: string; body: string; sort_order: number },
  is_published: boolean,
) {
  const row = { ...v, is_published };
  ok(
    (id
      ? await db().from("content_pages").update(row).eq("id", id)
      : await db().from("content_pages").insert(row)
    ).error,
  );
}
export async function deletePage(id: string) {
  ok((await db().from("content_pages").delete().eq("id", id)).error);
}
export async function getAnnouncement(): Promise<string> {
  const { data } = await db()
    .from("settings")
    .select("value")
    .eq("key", "announcement_text")
    .maybeSingle();
  return typeof data?.value === "string" ? data.value : "";
}
export async function saveAnnouncement(text: string) {
  ok(
    (
      await db()
        .from("settings")
        .upsert(
          { key: "announcement_text", value: text },
          { onConflict: "key" },
        )
    ).error,
  );
}

// ------------------------------------------------------------ analytics
export async function analyticsData(range: Range, now = new Date()) {
  const { days } = periods(range, now);
  const since = new Date(
    new Date(`${days[0]}T00:00:00Z`).getTime() - 5 * 3600000,
  ).toISOString();
  const { data, error } = await db()
    .from("orders")
    .select(
      "status,city,customer_phone,subtotal,discount_amount,bundle_discount,total,coupon_code,utm_source,order_items(title_snapshot,quantity,unit_price)",
    )
    .gte("created_at", since)
    .limit(20000);
  if (error) fail("Could not load analytics.", error);
  const orders: AnalyticsOrder[] = [];
  const lines: AnalyticsLine[] = [];
  for (const r of (data ?? []) as unknown as {
    status: string;
    city: string;
    customer_phone: string;
    subtotal: number | string;
    discount_amount: number | string | null;
    bundle_discount: number | string | null;
    total: number | string;
    coupon_code: string | null;
    utm_source: string | null;
    order_items: {
      title_snapshot: string;
      quantity: number;
      unit_price: number | string;
    }[];
  }[]) {
    orders.push({
      status: r.status,
      city: r.city,
      phone: r.customer_phone,
      subtotal: Number(r.subtotal),
      discount: Number(r.discount_amount ?? 0),
      bundle: Number(r.bundle_discount ?? 0),
      total: Number(r.total),
      coupon: r.coupon_code,
      utm_source: r.utm_source,
    });
    for (const i of r.order_items ?? [])
      lines.push({
        title: i.title_snapshot,
        quantity: i.quantity,
        unit_price: Number(i.unit_price),
        status: r.status,
      });
  }
  return analyze(orders, lines);
}

// ------------------------------------------------------------ privacy requests
export interface DataRequestRow {
  id: string;
  kind: "delete" | "export";
  name: string;
  phone: string;
  email: string | null;
  note: string | null;
  status: "open" | "done" | "rejected";
  created_at: string;
}
export async function createDataRequest(v: {
  kind: string;
  name: string;
  phone: string;
  email: string | null;
  note: string | null;
}) {
  ok((await db().from("data_requests").insert(v)).error);
}
export async function listDataRequests(): Promise<DataRequestRow[]> {
  const { data, error } = await db()
    .from("data_requests")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) fail("Could not load requests.", error);
  return (data ?? []) as DataRequestRow[];
}
export async function setDataRequestStatus(id: string, status: string) {
  ok((await db().from("data_requests").update({ status }).eq("id", id)).error);
}
/** Anonymises the customer with this phone and deletes their sign-in account if one exists. */
export async function erasePerson(phone: string, email: string | null) {
  const { data, error } = await db()
    .from("customers")
    .select("id")
    .eq("phone", phone)
    .maybeSingle();
  if (error) fail("Could not look up the customer.", error);
  if (data) {
    const r = await db().rpc("anonymize_customer", { p_customer_id: data.id });
    ok(r.error);
  }
  if (email) {
    const list = await db().auth.admin.listUsers({ page: 1, perPage: 1000 });
    const u = list.data?.users.find(
      (x) => x.email?.toLowerCase() === email.toLowerCase(),
    );
    if (u) ok((await db().auth.admin.deleteUser(u.id)).error);
  }
  return { customerFound: Boolean(data) };
}

// ------------------------------------------------------------ survey
export const SURVEY_SOURCES = {
  facebook_instagram: "Facebook or Instagram",
  tiktok: "TikTok",
  youtube: "YouTube",
  google: "Google search",
  friend_family: "Friend or family",
  other: "Other",
} as const;
export type SurveySource = keyof typeof SURVEY_SOURCES;

export async function saveSurvey(
  orderNumber: string,
  source: SurveySource,
  comment: string | null,
): Promise<"saved" | "exists" | "unknown_order"> {
  const { data, error } = await db()
    .from("orders")
    .select("id")
    .eq("order_number", orderNumber)
    .maybeSingle();
  if (error) fail("Could not look up the order.", error);
  if (!data) return "unknown_order";
  const ins = await db()
    .from("survey_responses")
    .insert({ order_id: data.id, source, comment });
  if (ins.error?.code === "23505") return "exists";
  ok(ins.error);
  return "saved";
}

export async function surveyBreakdown(range: Range, now = new Date()) {
  const { days } = periods(range, now);
  const since = new Date(
    new Date(`${days[0]}T00:00:00Z`).getTime() - 5 * 3600000,
  ).toISOString();
  const { data, error } = await db()
    .from("survey_responses")
    .select("source")
    .gte("created_at", since)
    .limit(20000);
  if (error) fail("Could not load survey answers.", error);
  const counts = new Map<string, number>();
  for (const r of (data ?? []) as { source: string }[])
    counts.set(r.source, (counts.get(r.source) ?? 0) + 1);
  return [...counts]
    .map(([source, n]) => ({
      label: SURVEY_SOURCES[source as SurveySource] ?? source,
      n,
    }))
    .sort((a, b) => b.n - a.n);
}
