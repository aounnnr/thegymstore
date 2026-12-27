import { describe, it, expect, beforeAll } from "vitest";
import type { PGlite } from "@electric-sql/pglite";
import { freshDb, as } from "./harness";

let db: PGlite;
let published: string;
let draft: string;
let archived: string;

const denied = (p: Promise<unknown>) => expect(p).rejects.toThrow();

beforeAll(async () => {
  db = await freshDb();
  await db.exec(`
    insert into public.categories (name, slug, is_active) values ('Gym wear','gym-wear',true), ('Hidden','hidden',false);
  `);
  const mk = async (slug: string, status: string) =>
    (
      await db.query<{ id: string }>(
        `insert into public.products (title, slug, status, supplier_name, supplier_reference, fulfillment_notes)
       values ($1,$1,$2,'HHC','REF-123','pack carefully') returning id`,
        [slug, status],
      )
    ).rows[0].id;
  published = await mk("pub-shirt", "published");
  draft = await mk("draft-shirt", "draft");
  archived = await mk("old-shirt", "archived");
  const mv = async (pid: string, price: number, avail: boolean) =>
    (
      await db.query<{ id: string }>(
        `insert into public.product_variants (product_id, selling_price, supplier_cost, weight_grams, is_available, options)
       values ($1,$2,700,300,$3,'{"size":"M"}') returning id`,
        [pid, price, avail],
      )
    ).rows[0].id;
  await mv(published, 1500, true);
  await mv(published, 1200, false);
  await mv(draft, 999, true);
  await db.query(
    `insert into public.product_images (product_id, storage_path) values ($1,'a.jpg'), ($2,'b.jpg')`,
    [published, draft],
  );
});

describe("base catalog tables are closed to browser roles", () => {
  for (const t of [
    "categories",
    "products",
    "product_variants",
    "product_images",
    "ai_generations",
  ]) {
    for (const role of ["anon", "authenticated"] as const) {
      it(`${role} cannot read or write ${t}`, async () => {
        await denied(
          as(db, role, null, () => db.query(`select * from public.${t}`)),
        );
        await denied(
          as(db, role, null, () => db.query(`delete from public.${t}`)),
        );
      });
    }
  }
});

describe("storefront views show only public data", () => {
  it("lists only published products", async () => {
    const r = await as(db, "anon", null, () =>
      db.query<{ slug: string }>("select slug from public.storefront_products"),
    );
    expect(r.rows.map((x) => x.slug)).toEqual(["pub-shirt"]);
  });
  it("hides inactive categories", async () => {
    const r = await as(db, "anon", null, () =>
      db.query<{ slug: string }>(
        "select slug from public.storefront_categories",
      ),
    );
    expect(r.rows.map((x) => x.slug)).toEqual(["gym-wear"]);
  });
  it("exposes the category photo path to the storefront", async () => {
    await db.query(
      "update public.categories set image_path = 'categories/x/a.jpg' where slug = 'gym-wear'",
    );
    const r = await as(db, "anon", null, () =>
      db.query<{ image_path: string }>(
        "select image_path from public.storefront_categories where slug = 'gym-wear'",
      ),
    );
    expect(r.rows[0].image_path).toBe("categories/x/a.jpg");
  });
  it("shows variants and images of published products only", async () => {
    const v = await as(db, "anon", null, () =>
      db.query<{ product_id: string }>(
        "select product_id from public.storefront_variants",
      ),
    );
    expect(new Set(v.rows.map((x) => x.product_id))).toEqual(
      new Set([published]),
    );
    expect(v.rows).toHaveLength(2);
    const i = await as(db, "anon", null, () =>
      db.query<{ product_id: string }>(
        "select product_id from public.storefront_images",
      ),
    );
    expect(i.rows.map((x) => x.product_id)).toEqual([published]);
  });
  it("price_from uses the cheapest AVAILABLE variant", async () => {
    const r = await as(db, "anon", null, () =>
      db.query<{ price_from: string }>(
        "select price_from from public.storefront_products",
      ),
    );
    expect(Number(r.rows[0].price_from)).toBe(1500);
  });
  it("no view exposes supplier or cost columns", async () => {
    const r = await db.query<{ table_name: string; column_name: string }>(
      `select table_name, column_name from information_schema.columns
       where table_schema='public' and table_name like 'storefront\\_%'
         and (column_name like 'supplier%' or column_name like 'fulfillment%' or column_name like '%cost%' or column_name like 'weight%')`,
    );
    expect(r.rows).toEqual([]);
  });
  it("selecting a cost column through a view fails", async () => {
    await denied(
      as(db, "anon", null, () =>
        db.query("select supplier_cost from public.storefront_variants"),
      ),
    );
    await denied(
      as(db, "anon", null, () =>
        db.query("select supplier_name from public.storefront_products"),
      ),
    );
  });
  it("signed-in customers get the same public view, nothing more", async () => {
    const r = await as(db, "authenticated", null, () =>
      db.query("select * from public.storefront_products"),
    );
    expect(r.rows).toHaveLength(1);
    await denied(
      as(db, "authenticated", null, () =>
        db.query("select * from public.products"),
      ),
    );
  });
});

describe("service role (server) can manage the catalog", () => {
  it("reads private columns", async () => {
    const r = await as(db, "service_role", null, () =>
      db.query<{ supplier_name: string }>(
        "select supplier_name from public.products where id=$1",
        [published],
      ),
    );
    expect(r.rows[0].supplier_name).toBe("HHC");
  });
});

describe("data rules", () => {
  it("sets published_at when a product is published", async () => {
    const r = await db.query<{ published_at: string | null }>(
      "select published_at from public.products where id=$1",
      [published],
    );
    expect(r.rows[0].published_at).not.toBeNull();
    const d = await db.query<{ published_at: string | null }>(
      "select published_at from public.products where id=$1",
      [draft],
    );
    expect(d.rows[0].published_at).toBeNull();
    await db.query(
      "update public.products set status='published' where id=$1",
      [draft],
    );
    const d2 = await db.query<{ published_at: string | null }>(
      "select published_at from public.products where id=$1",
      [draft],
    );
    expect(d2.rows[0].published_at).not.toBeNull();
    await db.query(
      "update public.products set status='draft', published_at=null where id=$1",
      [draft],
    );
  });
  it("rejects bad slugs, statuses and negative prices", async () => {
    await denied(
      db.query(
        "insert into public.products (title, slug) values ('x','Bad Slug')",
      ),
    );
    await denied(
      db.query(
        "insert into public.products (title, slug, status) values ('x','ok-slug','live')",
      ),
    );
    await denied(
      db.query(
        "insert into public.product_variants (product_id, selling_price) values ($1,-1)",
        [published],
      ),
    );
    await denied(
      db.query(
        "insert into public.products (title, slug) values ('dup','pub-shirt')",
      ),
    );
  });
  it("deleting a product removes its variants and images", async () => {
    await db.query("delete from public.products where id=$1", [archived]);
    const r = await db.query(
      "select 1 from public.product_variants where product_id=$1",
      [archived],
    );
    expect(r.rows).toHaveLength(0);
  });
  it("creates the public product-images bucket", async () => {
    const r = await db.query<{ public: boolean }>(
      "select public from storage.buckets where id='product-images'",
    );
    expect(r.rows[0].public).toBe(true);
  });
});
