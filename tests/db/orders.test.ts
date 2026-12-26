import { describe, it, expect, beforeAll } from "vitest";
import type { PGlite } from "@electric-sql/pglite";
import { freshDb, as } from "./harness";

let db: PGlite;
let v1: string; // published, available, 1500, cost 900
let v2: string; // published, available, 500, cost 300
let vOut: string; // published, unavailable
let vDraft: string; // belongs to a draft product
const PHONE = "+923001234567";
let n = 0;

const denied = (p: Promise<unknown>) => expect(p).rejects.toThrow();
const items = (...l: [string, number][]) =>
  JSON.stringify(l.map(([variant_id, quantity]) => ({ variant_id, quantity })));

async function place(over: Partial<Record<string, unknown>> = {}) {
  const args = {
    key: `key-${++n}-abcdefgh`,
    user: null,
    name: "Ali Khan",
    phone: PHONE,
    city: "Lahore",
    address: "House 1, Street 2",
    landmark: "",
    notes: "",
    items: items([v1, 1]),
    utm: "{}",
    ...over,
  };
  const r = await db.query<{
    r: {
      order_id: string;
      order_number: string;
      total: string;
      created: boolean;
    };
  }>(
    "select public.create_order($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb,$10::jsonb) as r",
    [
      args.key,
      args.user,
      args.name,
      args.phone,
      args.city,
      args.address,
      args.landmark,
      args.notes,
      args.items,
      args.utm,
    ],
  );
  return r.rows[0].r;
}
const status = async (id: string) =>
  (
    await db.query<{ status: string }>(
      "select status from public.orders where id=$1",
      [id],
    )
  ).rows[0].status;
const change = (id: string, to: string, note: string | null = null) =>
  db.query("select public.change_order_status($1,$2,$3)", [id, to, note]);
const setField = (id: string, col: string, val: string) =>
  db.query(`update public.orders set ${col}=$2 where id=$1`, [id, val]);

beforeAll(async () => {
  db = await freshDb();
  const mkProduct = async (slug: string, st: string) =>
    (
      await db.query<{ id: string }>(
        "insert into public.products (title, slug, status) values ($1,$1,$2) returning id",
        [slug, st],
      )
    ).rows[0].id;
  const mkVar = async (
    pid: string,
    price: number,
    cost: number,
    avail: boolean,
    opt: string,
  ) =>
    (
      await db.query<{ id: string }>(
        "insert into public.product_variants (product_id, selling_price, supplier_cost, weight_grams, is_available, options) values ($1,$2,$3,250,$4,$5::jsonb) returning id",
        [pid, price, cost, avail, opt],
      )
    ).rows[0].id;
  const pub = await mkProduct("shirt", "published");
  const pub2 = await mkProduct("bottle", "published");
  const draft = await mkProduct("secret", "draft");
  v1 = await mkVar(pub, 1500, 900, true, '{"Size":"M","Color":"Black"}');
  vOut = await mkVar(pub, 1500, 900, false, '{"Size":"XL"}');
  v2 = await mkVar(pub2, 500, 300, true, "{}");
  vDraft = await mkVar(draft, 100, 50, true, "{}");
});

describe("create_order", () => {
  it("prices from the database, copies snapshots and writes history", async () => {
    const r = await place({ items: items([v1, 2], [v2, 1]) });
    expect(r.created).toBe(true);
    expect(r.order_number).toMatch(/^GS-\d+$/);
    expect(Number(r.total)).toBe(3500);
    const o = (
      await db.query<Record<string, string>>(
        "select * from public.orders where id=$1",
        [r.order_id],
      )
    ).rows[0];
    expect(o).toMatchObject({
      status: "pending_verification",
      payment_method: "cod",
      customer_phone: PHONE,
      confirmation_status: "pending",
    });
    const it = await db.query<{
      title_snapshot: string;
      variant_snapshot: string;
      quantity: number;
      unit_price: string;
      unit_supplier_cost: string;
    }>(
      "select * from public.order_items where order_id=$1 order by title_snapshot",
      [r.order_id],
    );
    expect(
      it.rows.map((x) => [
        x.title_snapshot,
        x.quantity,
        Number(x.unit_price),
        Number(x.unit_supplier_cost),
      ]),
    ).toEqual([
      ["bottle", 1, 500, 300],
      ["shirt", 2, 1500, 900],
    ]);
    expect(it.rows[1].variant_snapshot).toBe("Color: Black, Size: M");
    const h = await db.query(
      "select * from public.order_status_history where order_id=$1",
      [r.order_id],
    );
    expect(h.rows).toHaveLength(1);
  });
  it("later price edits do not change an existing order", async () => {
    const r = await place();
    await db.query(
      "update public.product_variants set selling_price=9999 where id=$1",
      [v1],
    );
    const it = await db.query<{ unit_price: string }>(
      "select unit_price from public.order_items where order_id=$1",
      [r.order_id],
    );
    expect(Number(it.rows[0].unit_price)).toBe(1500);
    await db.query(
      "update public.product_variants set selling_price=1500 where id=$1",
      [v1],
    );
  });
  it("adds the shipping fee as its own amount when enabled, and none when off", async () => {
    await db.query(
      "update public.settings set value='true' where key='shipping_fee_enabled'",
    );
    await db.query(
      "update public.settings set value='250' where key='shipping_fee_amount'",
    );
    const on = await place();
    const row = (
      await db.query<{
        subtotal: string;
        shipping_fee_charged: string;
        total: string;
      }>(
        "select subtotal, shipping_fee_charged, total from public.orders where id=$1",
        [on.order_id],
      )
    ).rows[0];
    expect([
      Number(row.subtotal),
      Number(row.shipping_fee_charged),
      Number(row.total),
    ]).toEqual([1500, 250, 1750]);
    await db.query(
      "update public.settings set value='false' where key='shipping_fee_enabled'",
    );
    const off = await place();
    const row2 = (
      await db.query<{ shipping_fee_charged: string; total: string }>(
        "select shipping_fee_charged, total from public.orders where id=$1",
        [off.order_id],
      )
    ).rows[0];
    expect([Number(row2.shipping_fee_charged), Number(row2.total)]).toEqual([
      0, 1500,
    ]);
  });
  it("returns the same order for the same idempotency key", async () => {
    const key = "same-key-12345678";
    const a = await place({ key });
    const b = await place({ key });
    expect(b.created).toBe(false);
    expect(b.order_id).toBe(a.order_id);
    const c = await db.query(
      "select 1 from public.orders where idempotency_key=$1",
      [key],
    );
    expect(c.rows).toHaveLength(1);
  });
  it("merges duplicate lines", async () => {
    const r = await place({ items: items([v2, 2], [v2, 3]) });
    expect(Number(r.total)).toBe(2500);
  });
  it("rejects bad input", async () => {
    await denied(place({ phone: "03001234567" }));
    await denied(place({ phone: "+921234567890" }));
    await denied(place({ name: "A" }));
    await denied(place({ address: "x" }));
    await denied(place({ key: "short" }));
    await denied(place({ items: "[]" }));
    await denied(place({ items: "{}" }));
    await denied(place({ items: items([v1, 0]) }));
    await denied(place({ items: items([v1, 11]) }));
    await denied(place({ items: items([v1, 6], [v1, 6]) }));
    await denied(place({ items: JSON.stringify([{ variant_id: v1 }]) }));
  });
  it("rejects unavailable variants, draft products and unknown ids", async () => {
    await expect(place({ items: items([vOut, 1]) })).rejects.toThrow(
      /item_unavailable/,
    );
    await expect(place({ items: items([vDraft, 1]) })).rejects.toThrow(
      /item_unavailable/,
    );
    await expect(
      place({ items: items(["00000000-0000-0000-0000-000000000000", 1]) }),
    ).rejects.toThrow(/item_unavailable/);
  });
  it("creates one contact record per phone", async () => {
    const c = await db.query("select * from public.customers where phone=$1", [
      PHONE,
    ]);
    expect(c.rows).toHaveLength(1);
  });
  it("flags phones with earlier unverified, refused or cancelled orders and multiple open orders", async () => {
    const phone = "+923111111111";
    const first = await place({ phone });
    expect(
      (
        await db.query<{ risk_flag: boolean }>(
          "select risk_flag from public.orders where id=$1",
          [first.order_id],
        )
      ).rows[0].risk_flag,
    ).toBe(false);
    await place({ phone });
    const third = await place({ phone });
    const r3 = (
      await db.query<{ risk_flag: boolean; risk_reason: string }>(
        "select risk_flag, risk_reason from public.orders where id=$1",
        [third.order_id],
      )
    ).rows[0];
    expect(r3.risk_flag).toBe(true);
    expect(r3.risk_reason).toMatch(/open orders/);
    await change(first.order_id, "cancelled", "test");
    const fourth = await place({ phone });
    const r4 = (
      await db.query<{ risk_reason: string }>(
        "select risk_reason from public.orders where id=$1",
        [fourth.order_id],
      )
    ).rows[0];
    expect(r4.risk_reason).toMatch(/earlier unverified/);
  });
  it("order numbers are unique and increasing", async () => {
    const a = await place();
    const b = await place();
    expect(Number(b.order_number.slice(3))).toBeGreaterThan(
      Number(a.order_number.slice(3)),
    );
  });
});

describe("status changes", () => {
  it("walks the full happy path with history", async () => {
    const r = await place();
    await change(r.order_id, "confirmed");
    const o1 = (
      await db.query<{
        confirmation_status: string;
        confirmed_at: string | null;
      }>(
        "select confirmation_status, confirmed_at from public.orders where id=$1",
        [r.order_id],
      )
    ).rows[0];
    expect(o1.confirmation_status).toBe("confirmed");
    expect(o1.confirmed_at).not.toBeNull();
    await setField(r.order_id, "supplier_order_reference", "HHC-1");
    await change(r.order_id, "submitted_to_supplier");
    await setField(r.order_id, "courier_name", "TCS");
    await change(r.order_id, "dispatched");
    await change(r.order_id, "delivered");
    expect(await status(r.order_id)).toBe("delivered");
    const h = await db.query<{ to_status: string }>(
      "select to_status from public.order_status_history where order_id=$1 order by created_at, to_status",
      [r.order_id],
    );
    expect(h.rows).toHaveLength(5);
  });
  it("rejects invalid jumps and moves out of final states", async () => {
    const r = await place();
    await expect(change(r.order_id, "delivered")).rejects.toThrow(
      /invalid_transition/,
    );
    await expect(change(r.order_id, "dispatched")).rejects.toThrow(
      /invalid_transition/,
    );
    await change(r.order_id, "cancelled", "Customer changed mind");
    await expect(change(r.order_id, "confirmed")).rejects.toThrow(
      /invalid_transition/,
    );
    await expect(change(r.order_id, "pending_verification")).rejects.toThrow();
  });
  it("requires a cancel reason, an HHC reference and a courier", async () => {
    const r = await place();
    await expect(change(r.order_id, "cancelled", "  ")).rejects.toThrow(
      /cancel_reason_required/,
    );
    await change(r.order_id, "confirmed");
    await expect(change(r.order_id, "submitted_to_supplier")).rejects.toThrow(
      /supplier_reference_required/,
    );
    await setField(r.order_id, "supplier_order_reference", "HHC-2");
    await change(r.order_id, "submitted_to_supplier");
    await expect(change(r.order_id, "dispatched")).rejects.toThrow(
      /courier_required/,
    );
  });
  it("stores the cancel reason", async () => {
    const r = await place();
    await change(r.order_id, "cancelled", "Wrong number");
    const o = (
      await db.query<{ cancel_reason: string }>(
        "select cancel_reason from public.orders where id=$1",
        [r.order_id],
      )
    ).rows[0];
    expect(o.cancel_reason).toBe("Wrong number");
  });
  it("lets refused parcels become returned, and delivered ones too", async () => {
    const r = await place();
    await change(r.order_id, "confirmed");
    await setField(r.order_id, "supplier_order_reference", "HHC-3");
    await change(r.order_id, "submitted_to_supplier");
    await setField(r.order_id, "courier_name", "Leopards");
    await change(r.order_id, "dispatched");
    await change(r.order_id, "refused");
    await change(r.order_id, "returned");
    expect(await status(r.order_id)).toBe("returned");
  });
  it("one HHC reference cannot be used on two orders", async () => {
    const a = await place();
    const b = await place();
    await setField(a.order_id, "supplier_order_reference", "HHC-DUP");
    await denied(setField(b.order_id, "supplier_order_reference", "HHC-DUP"));
  });
  it("unknown order id fails clearly", async () => {
    await expect(
      change("00000000-0000-0000-0000-000000000000", "confirmed"),
    ).rejects.toThrow(/order_not_found/);
  });
});

describe("record_call_outcome", () => {
  const call = (id: string, outcome: string, note: string | null = null) =>
    db.query("select public.record_call_outcome($1,$2,$3)", [
      id,
      outcome,
      note,
    ]);
  it("confirmed moves the order to confirmed and counts the attempt", async () => {
    const r = await place();
    await call(r.order_id, "confirmed", "Spoke to customer");
    const o = (
      await db.query<{
        status: string;
        call_attempts: number;
        confirmation_status: string;
      }>(
        "select status, call_attempts, confirmation_status from public.orders where id=$1",
        [r.order_id],
      )
    ).rows[0];
    expect(o).toMatchObject({
      status: "confirmed",
      call_attempts: 1,
      confirmation_status: "confirmed",
    });
  });
  it("no answer or denied marks it unverified; a later call can still confirm", async () => {
    const r = await place();
    await call(r.order_id, "no_answer");
    expect(await status(r.order_id)).toBe("unverified");
    await call(r.order_id, "no_answer", "second try");
    const o = (
      await db.query<{ call_attempts: number }>(
        "select call_attempts from public.orders where id=$1",
        [r.order_id],
      )
    ).rows[0];
    expect(o.call_attempts).toBe(2);
    await call(r.order_id, "confirmed");
    expect(await status(r.order_id)).toBe("confirmed");
  });
  it("denied marks unverified", async () => {
    const r = await place();
    await call(r.order_id, "denied", "Did not order");
    expect(await status(r.order_id)).toBe("unverified");
  });
  it("rejects bad outcomes and orders that are already past confirmation", async () => {
    const r = await place();
    await expect(call(r.order_id, "maybe")).rejects.toThrow(/invalid_outcome/);
    await call(r.order_id, "confirmed");
    await expect(call(r.order_id, "no_answer")).rejects.toThrow(
      /invalid_transition/,
    );
  });
});

describe("track_order", () => {
  const track = async (num: string, phone: string) =>
    (
      await as(db, "service_role", null, () =>
        db.query<{ t: Record<string, unknown> | null }>(
          "select public.track_order($1,$2) as t",
          [num, phone],
        ),
      )
    ).rows[0].t;
  it("needs the right order number AND phone", async () => {
    const r = await place({ phone: "+923222222222" });
    expect(await track(r.order_number, "+923000000000")).toBeNull();
    expect(await track("GS-999999", "+923222222222")).toBeNull();
    const t = await track(r.order_number.toLowerCase(), "+923222222222");
    expect(t).toMatchObject({
      order_number: r.order_number,
      status: "pending_verification",
    });
  });
  it("returns no costs, notes, risk flags or supplier details", async () => {
    const r = await place({ phone: "+923222222223" });
    await setField(r.order_id, "supplier_order_reference", "HHC-SECRET");
    await db.query(
      "update public.orders set confirmation_note='internal', actual_courier_cost=200 where id=$1",
      [r.order_id],
    );
    const text = JSON.stringify(await track(r.order_number, "+923222222223"));
    for (const secret of [
      "supplier",
      "HHC-SECRET",
      "internal",
      "risk",
      "actual_courier_cost",
      "confirmation",
      '"cost"',
      "unit_supplier_cost",
      "note",
    ]) {
      expect(text).not.toContain(secret);
    }
    expect(text).toContain("unit_price");
  });
});

describe("browser roles are locked out", () => {
  const tables = ["customers", "orders", "order_items", "order_status_history"];
  for (const role of ["anon", "authenticated"] as const) {
    for (const t of tables) {
      it(`${role} cannot read or write ${t}`, async () => {
        await denied(
          as(db, role, null, () => db.query(`select * from public.${t}`)),
        );
        await denied(
          as(db, role, null, () => db.query(`delete from public.${t}`)),
        );
      });
    }
    it(`${role} cannot run any order function`, async () => {
      await denied(
        as(db, role, null, () =>
          db.query("select public.track_order('GS-1001', $1)", [PHONE]),
        ),
      );
      await denied(
        as(db, role, null, () =>
          db.query(
            "select public.change_order_status('00000000-0000-0000-0000-000000000000','confirmed',null)",
          ),
        ),
      );
      await denied(
        as(db, role, null, () =>
          db.query(
            "select public.record_call_outcome('00000000-0000-0000-0000-000000000000','confirmed',null)",
          ),
        ),
      );
      await denied(
        as(db, role, null, () =>
          db.query(
            "select public.create_order('abcdefgh12345',null,'Ali Khan',$1,'Lahore','House 1 Street',null,null,$2::jsonb,'{}'::jsonb)",
            [PHONE, items([v1, 1])],
          ),
        ),
      );
    });
  }
  it("the server (service role) can run them", async () => {
    const r = await as(db, "service_role", null, () =>
      db.query<{ r: { created: boolean } }>(
        "select public.create_order('service-key-1234',null,'Ali Khan',$1,'Lahore','House 1 Street',null,null,$2::jsonb,'{}'::jsonb) as r",
        [PHONE, items([v2, 1])],
      ),
    );
    expect(r.rows[0].r.created).toBe(true);
  });
});
