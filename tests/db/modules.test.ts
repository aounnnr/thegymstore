import { describe, it, expect, beforeAll } from "vitest";
import type { PGlite } from "@electric-sql/pglite";
import { freshDb, as } from "./harness";

let db: PGlite;
let pid: string;
let vid: string;
let n = 0;
const PHONE = "+923001234567";
const denied = (p: Promise<unknown>) => expect(p).rejects.toThrow();

async function order(coupon: string | null = null, qty = 2) {
  const r = await db.query<{ r: { order_id: string; total: string } }>(
    "select public.create_order($1,null,'Ali Khan',$2,'Lahore','House 1, Street 2','','',$3::jsonb,'{}'::jsonb,$4) as r",
    [
      `key-${++n}-abcdefgh`,
      PHONE,
      JSON.stringify([{ variant_id: vid, quantity: qty }]),
      coupon,
    ],
  );
  return r.rows[0].r;
}
const coupon = (code: string, kind: string, value: number, extra = "") =>
  db.query(
    `insert into public.coupons (code, kind, value ${extra ? "," + extra.split("=")[0] : ""}) values ($1,$2,$3 ${extra ? "," + extra.split("=")[1] : ""})`,
    [code, kind, value],
  );

beforeAll(async () => {
  db = await freshDb();
  pid = (
    await db.query<{ id: string }>(
      "insert into public.products (title, slug, status) values ('Shirt','shirt','published') returning id",
    )
  ).rows[0].id;
  vid = (
    await db.query<{ id: string }>(
      "insert into public.product_variants (product_id, selling_price, supplier_cost) values ($1,1000,600) returning id",
      [pid],
    )
  ).rows[0].id;
});

describe("coupons", () => {
  it("applies a percent coupon, records it and counts the use", async () => {
    await coupon("SAVE10", "percent", 10);
    const r = await order("save10");
    expect(Number(r.total)).toBe(1800);
    const o = (
      await db.query<Record<string, string>>(
        "select discount_amount, coupon_code from public.orders where id=$1",
        [r.order_id],
      )
    ).rows[0];
    expect(o).toMatchObject({
      discount_amount: "200.00",
      coupon_code: "SAVE10",
    });
    const c = await db.query<{ used_count: number }>(
      "select used_count from public.coupons where code='SAVE10'",
    );
    expect(c.rows[0].used_count).toBe(1);
  });
  it("caps a fixed coupon at the subtotal", async () => {
    await coupon("BIG", "fixed", 99999);
    expect(Number((await order("BIG")).total)).toBe(0);
  });
  it("rejects unknown, exhausted, expired, inactive and below-minimum coupons", async () => {
    await coupon("ONCE", "fixed", 100, "max_uses=1");
    await order("ONCE");
    await denied(order("ONCE"));
    await denied(order("NOPE"));
    await coupon("OLD", "fixed", 100, "expires_at='2020-01-01'");
    await denied(order("OLD"));
    await coupon("MIN", "fixed", 100, "min_subtotal=5000");
    await denied(order("MIN"));
    await coupon("OFF", "fixed", 100, "is_active=false");
    await denied(order("OFF"));
  });
  it("a failed coupon does not create an order", async () => {
    const before = (await db.query("select 1 from public.orders")).rows.length;
    await denied(order("NOPE"));
    expect((await db.query("select 1 from public.orders")).rows.length).toBe(
      before,
    );
  });
  it("previews the discount and is closed to browser roles", async () => {
    const r = await db.query<{ d: string }>(
      "select public.preview_coupon('save10', 1000) as d",
    );
    expect(Number(r.rows[0].d)).toBe(100);
    await denied(
      as(db, "anon", null, () =>
        db.query("select public.preview_coupon('SAVE10',1000)"),
      ),
    );
    await denied(
      as(db, "anon", null, () => db.query("select * from public.coupons")),
    );
  });
});

describe("reviews", () => {
  let delivered: string;
  it("needs a delivered order containing the product", async () => {
    const o = await order();
    delivered = o.order_id;
    const submit = (phone = PHONE, rating = 5) =>
      db.query(
        "select public.submit_review($1,$2,$3,$4,'Great quality shirt')",
        [pid, "GS-0", phone, rating],
      );
    await denied(submit());
    const num = (
      await db.query<{ order_number: string }>(
        "select order_number from public.orders where id=$1",
        [delivered],
      )
    ).rows[0].order_number;
    await db.query("update public.orders set status='delivered' where id=$1", [
      delivered,
    ]);
    const go = (phone: string, rating: number) =>
      db.query(
        "select public.submit_review($1,$2,$3,$4,'Great quality shirt')",
        [pid, num, phone, rating],
      );
    await denied(go("+923009999999", 5));
    await denied(go(PHONE, 9));
    await go(PHONE, 5);
    await denied(go(PHONE, 4)); // one review per order and product
  });
  it("is hidden until approved and shows first name only", async () => {
    const hidden = await as(db, "anon", null, () =>
      db.query("select * from public.storefront_reviews"),
    );
    expect(hidden.rows).toHaveLength(0);
    await db.query("update public.reviews set status='approved'");
    const shown = await as(db, "anon", null, () =>
      db.query<{ customer_name: string }>(
        "select * from public.storefront_reviews",
      ),
    );
    expect(shown.rows).toHaveLength(1);
    expect(shown.rows[0].customer_name).toBe("Ali");
    await denied(
      as(db, "anon", null, () => db.query("select * from public.reviews")),
    );
  });
});

describe("content pages and suppliers", () => {
  it("shows only published pages to the public", async () => {
    await db.query(
      "insert into public.content_pages (slug,title,body,is_published) values ('about','About','Hi',true),('draft','Draft','x',false)",
    );
    const r = await as(db, "anon", null, () =>
      db.query<{ slug: string }>("select slug from public.storefront_pages"),
    );
    expect(r.rows.map((x) => x.slug)).toEqual(["about"]);
    await denied(
      as(db, "anon", null, () =>
        db.query("select * from public.content_pages"),
      ),
    );
  });
  it("keeps suppliers closed to the public and links products", async () => {
    const s = (
      await db.query<{ id: string }>(
        "insert into public.suppliers (name) values ('HHC') returning id",
      )
    ).rows[0].id;
    await db.query("update public.products set supplier_id=$1", [s]);
    await denied(
      as(db, "anon", null, () => db.query("select * from public.suppliers")),
    );
    await db.query("delete from public.suppliers");
    const p = await db.query<{ supplier_id: string | null }>(
      "select supplier_id from public.products",
    );
    expect(p.rows[0].supplier_id).toBeNull();
  });
});

describe("privacy", () => {
  const phone = "+923007654321";
  let cid: string;
  it("anonymises personal details but keeps the order amounts", async () => {
    cid = (
      await db.query<{ id: string }>(
        "insert into public.customers (phone, name, notes) values ($1,'Sara','vip') returning id",
        [phone],
      )
    ).rows[0].id;
    await db.query(
      `insert into public.orders (idempotency_key, customer_id, status, customer_name, customer_phone, city, address, landmark, notes, subtotal, shipping_fee_charged, total)
       values ('anon-key-12345', $1, 'delivered', 'Sara Khan', $2, 'Lahore', 'House 9, Street 3', 'near park', 'call first', 1000, 200, 1200)`,
      [cid, phone],
    );
    await db.query("select public.anonymize_customer($1)", [cid]);
    const o = (
      await db.query<Record<string, string>>(
        "select customer_name, customer_phone, address, landmark, notes, total from public.orders where customer_id=$1",
        [cid],
      )
    ).rows[0];
    expect(o).toMatchObject({
      customer_name: "Deleted customer",
      address: "Deleted",
      landmark: null,
      notes: null,
      total: "1200.00",
    });
    expect(o.customer_phone).not.toBe(phone);
    const c = (
      await db.query<Record<string, string | null>>(
        "select name, notes, phone from public.customers where id=$1",
        [cid],
      )
    ).rows[0];
    expect(c.name).toBeNull();
    expect(c.phone).not.toBe(phone);
  });
  it("refuses while an order is still in progress", async () => {
    const id = (
      await db.query<{ id: string }>(
        "insert into public.customers (phone) values ('+923001112223') returning id",
      )
    ).rows[0].id;
    await db.query(
      `insert into public.orders (idempotency_key, customer_id, customer_name, customer_phone, city, address, subtotal, shipping_fee_charged, total)
       values ('anon-key-67890', $1, 'Bilal', '+923001112223', 'Karachi', 'Flat 4, Block 2', 500, 0, 500)`,
      [id],
    );
    await denied(db.query("select public.anonymize_customer($1)", [id]));
  });
  it("keeps deletion requests and business settings safe", async () => {
    await denied(
      as(db, "anon", null, () =>
        db.query("select * from public.data_requests"),
      ),
    );
    await denied(
      as(db, "anon", null, () =>
        db.query(
          "insert into public.data_requests (kind,name,phone) values ('delete','A B','+923001234567')",
        ),
      ),
    );
    const r = await as(db, "anon", null, () =>
      db.query<{ key: string }>(
        "select key from public.public_settings where key like 'business_%'",
      ),
    );
    expect(r.rows.length).toBe(5);
  });
});

describe("bundle tiers and free shipping", () => {
  const setting = (key: string, value: unknown) =>
    db.query(
      "insert into public.settings (key,value) values ($1,$2::jsonb) on conflict (key) do update set value = excluded.value",
      [key, JSON.stringify(value)],
    );
  const row = async (id: string) =>
    (
      await db.query<Record<string, string>>(
        "select subtotal, discount_amount, bundle_discount, shipping_fee_charged, total from public.orders where id=$1",
        [id],
      )
    ).rows[0];

  it("applies the best bundle tier and the shipping fee", async () => {
    await setting("shipping_fee_enabled", true);
    await setting("shipping_fee_amount", 250);
    await setting("bundle_tiers", [
      { min_qty: 2, percent: 5 },
      { min_qty: 3, percent: 10 },
    ]);
    const two = await row((await order(null, 2)).order_id);
    expect(two).toMatchObject({
      subtotal: "2000.00",
      bundle_discount: "100.00",
      shipping_fee_charged: "250.00",
      total: "2150.00",
    });
    const three = await row((await order(null, 3)).order_id);
    expect(three).toMatchObject({
      bundle_discount: "300.00",
      total: "2950.00",
    });
    const one = await row((await order(null, 1)).order_id);
    expect(one).toMatchObject({ bundle_discount: "0.00", total: "1250.00" });
  });
  it("waives shipping at the threshold, measured after the bundle discount", async () => {
    await setting("free_shipping_threshold", 1900);
    expect(await row((await order(null, 2)).order_id)).toMatchObject({
      shipping_fee_charged: "0.00",
      total: "1900.00",
    });
    await setting("free_shipping_threshold", 1901);
    expect(await row((await order(null, 2)).order_id)).toMatchObject({
      shipping_fee_charged: "250.00",
    });
  });
  it("applies a coupon to the amount after the bundle discount and records both", async () => {
    await setting("free_shipping_threshold", 0);
    await coupon("TEN", "percent", 10);
    const r = await row((await order("TEN", 2)).order_id);
    expect(r).toMatchObject({
      bundle_discount: "100.00",
      discount_amount: "290.00",
      total: "1960.00",
    });
  });
  it("does nothing when tiers and threshold are switched off", async () => {
    await setting("bundle_tiers", []);
    await setting("free_shipping_threshold", 0);
    expect(await row((await order(null, 3)).order_id)).toMatchObject({
      bundle_discount: "0.00",
      discount_amount: "0.00",
    });
  });
});

describe("survey and benefits", () => {
  it("allows one answer per order and keeps it private", async () => {
    const id = (await order()).order_id;
    await db.query(
      "insert into public.survey_responses (order_id, source) values ($1,'tiktok')",
      [id],
    );
    await denied(
      db.query(
        "insert into public.survey_responses (order_id, source) values ($1,'google')",
        [id],
      ),
    );
    await denied(
      db.query(
        "insert into public.survey_responses (order_id, source) values ($1,'nonsense')",
        [id],
      ),
    );
    await denied(
      as(db, "anon", null, () =>
        db.query("select * from public.survey_responses"),
      ),
    );
  });
  it("shows benefits publicly and limits them to six", async () => {
    await db.query(
      "update public.products set benefits = array['Durable','Easy to clean']",
    );
    const r = await as(db, "anon", null, () =>
      db.query<{ benefits: string[] }>(
        "select benefits from public.storefront_products",
      ),
    );
    expect(r.rows[0].benefits).toEqual(["Durable", "Easy to clean"]);
    await denied(
      db.query(
        "update public.products set benefits = array['1','2','3','4','5','6','7']",
      ),
    );
  });
});
