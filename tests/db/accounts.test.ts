import { describe, it, expect, beforeAll } from "vitest";
import type { PGlite } from "@electric-sql/pglite";
import { freshDb, as } from "./harness";

let db: PGlite;
let alice: string;
let bob: string;
const denied = (p: Promise<unknown>) => expect(p).rejects.toThrow();
const asUser = <T>(id: string, fn: () => Promise<T>) =>
  as(db, "authenticated", id, fn);

beforeAll(async () => {
  db = await freshDb();
  alice = (
    await db.query<{ id: string }>(
      "insert into auth.users (email) values ('a@x.com') returning id",
    )
  ).rows[0].id;
  bob = (
    await db.query<{ id: string }>(
      "insert into auth.users (email, raw_user_meta_data) values ('b@x.com','{\"name\":\"Bob\"}') returning id",
    )
  ).rows[0].id;
});

describe("a signed-in customer and their profile (as the app does it, through their own session)", () => {
  it("can read their own profile and sees the name stored at signup", async () => {
    const r = await asUser(bob, () =>
      db.query<{ full_name: string }>(
        "select full_name from public.customer_profiles",
      ),
    );
    expect(r.rows).toEqual([{ full_name: "Bob" }]);
  });
  it("can upsert their own name and phone", async () => {
    await asUser(alice, () =>
      db.query(
        `insert into public.customer_profiles (user_id, full_name, phone) values ($1,'Alice','+923001234567')
       on conflict (user_id) do update set full_name = excluded.full_name, phone = excluded.phone`,
        [alice],
      ),
    );
    const r = await asUser(alice, () =>
      db.query<{ full_name: string; phone: string }>(
        "select full_name, phone from public.customer_profiles",
      ),
    );
    expect(r.rows).toEqual([{ full_name: "Alice", phone: "+923001234567" }]);
  });
  it("cannot create or change another customer's profile", async () => {
    await denied(
      asUser(alice, () =>
        db.query(
          "insert into public.customer_profiles (user_id, full_name) values ($1,'Fake')",
          [bob],
        ),
      ),
    );
    const r = await asUser(alice, () =>
      db.query(
        "update public.customer_profiles set full_name='Hacked' where user_id=$1 returning 1",
        [bob],
      ),
    );
    expect(r.rows).toHaveLength(0);
  });
});

describe("saved addresses", () => {
  let addrId: string;
  it("can add, list, update and delete their own addresses", async () => {
    addrId = (
      await asUser(alice, () =>
        db.query<{ id: string }>(
          "insert into public.customer_addresses (user_id, label, city, address, is_default) values ($1,'Home','Lahore','House 1 Street 2',true) returning id",
          [alice],
        ),
      )
    ).rows[0].id;
    await asUser(alice, () =>
      db.query(
        "update public.customer_addresses set city='Karachi' where id=$1",
        [addrId],
      ),
    );
    const r = await asUser(alice, () =>
      db.query<{ city: string }>("select city from public.customer_addresses"),
    );
    expect(r.rows).toEqual([{ city: "Karachi" }]);
  });
  it("cannot see, change, delete or add addresses for someone else", async () => {
    expect(
      (
        await asUser(bob, () =>
          db.query("select * from public.customer_addresses"),
        )
      ).rows,
    ).toHaveLength(0);
    expect(
      (
        await asUser(bob, () =>
          db.query(
            "update public.customer_addresses set city='X' where id=$1 returning 1",
            [addrId],
          ),
        )
      ).rows,
    ).toHaveLength(0);
    expect(
      (
        await asUser(bob, () =>
          db.query(
            "delete from public.customer_addresses where id=$1 returning 1",
            [addrId],
          ),
        )
      ).rows,
    ).toHaveLength(0);
    await denied(
      asUser(bob, () =>
        db.query(
          "insert into public.customer_addresses (user_id, city, address) values ($1,'Lahore','Spoofed address')",
          [alice],
        ),
      ),
    );
    expect(
      (
        await asUser(bob, () =>
          db.query(
            "update public.customer_addresses set user_id=$1 where id=$2 returning 1",
            [bob, addrId],
          ),
        )
      ).rows,
    ).toHaveLength(0);
    // an owner cannot hand their own address to another customer either
    await denied(
      asUser(alice, () =>
        db.query(
          "update public.customer_addresses set user_id=$1 where id=$2",
          [bob, addrId],
        ),
      ),
    );
  });
  it("can delete their own address", async () => {
    await asUser(alice, () =>
      db.query("delete from public.customer_addresses where id=$1", [addrId]),
    );
    expect(
      (
        await asUser(alice, () =>
          db.query("select * from public.customer_addresses"),
        )
      ).rows,
    ).toHaveLength(0);
  });
});

describe("a signed-in customer still cannot reach store data", () => {
  it("cannot read orders, customers, costs or settings, and anon cannot read profiles", async () => {
    for (const t of [
      "orders",
      "order_items",
      "customers",
      "settings",
      "audit_logs",
      "products",
      "product_variants",
    ]) {
      await denied(asUser(alice, () => db.query(`select * from public.${t}`)));
    }
    await denied(
      as(db, "anon", null, () =>
        db.query("select * from public.customer_profiles"),
      ),
    );
  });
  it("an order placed with their user id is not readable by them directly (account pages go through the server)", async () => {
    const p = (
      await db.query<{ id: string }>(
        "insert into public.products (title, slug, status) values ('t','t','published') returning id",
      )
    ).rows[0].id;
    const v = (
      await db.query<{ id: string }>(
        "insert into public.product_variants (product_id, selling_price, supplier_cost) values ($1,100,60) returning id",
        [p],
      )
    ).rows[0].id;
    const r = await db.query<{ r: { order_id: string } }>(
      "select public.create_order('acct-key-12345678',$1,'Alice A','+923001234567','Lahore','House 1 Street 2',null,null,$2::jsonb,'{}') as r",
      [alice, JSON.stringify([{ variant_id: v, quantity: 1 }])],
    );
    const o = await db.query<{ user_id: string }>(
      "select user_id from public.orders where id=$1",
      [r.rows[0].r.order_id],
    );
    expect(o.rows[0].user_id).toBe(alice);
    await denied(asUser(alice, () => db.query("select * from public.orders")));
  });
  it("deleting the auth user removes profile and addresses but keeps the order", async () => {
    await db.query(
      "insert into public.customer_addresses (user_id, city, address) values ($1,'Lahore','House 9 Street 9')",
      [alice],
    );
    await db.query("delete from auth.users where id=$1", [alice]);
    expect(
      (
        await db.query(
          "select 1 from public.customer_profiles where user_id=$1",
          [alice],
        )
      ).rows,
    ).toHaveLength(0);
    expect(
      (
        await db.query(
          "select 1 from public.customer_addresses where user_id=$1",
          [alice],
        )
      ).rows,
    ).toHaveLength(0);
    const o = await db.query<{ user_id: string | null }>(
      "select user_id from public.orders where idempotency_key='acct-key-12345678'",
    );
    expect(o.rows).toHaveLength(1);
    expect(o.rows[0].user_id).toBeNull();
  });
});
