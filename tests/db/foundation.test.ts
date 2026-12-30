import { describe, it, expect, beforeAll } from "vitest";
import type { PGlite } from "@electric-sql/pglite";
import { freshDb, as } from "./harness";

let db: PGlite;
let alice: string;
let bob: string;

async function denied(p: Promise<unknown>) {
  await expect(p).rejects.toThrow();
}

beforeAll(async () => {
  db = await freshDb();
  const a = await db.query<{ id: string }>(
    `insert into auth.users (email, raw_user_meta_data) values ('a@example.com', '{"full_name":"Alice"}') returning id`,
  );
  const b = await db.query<{ id: string }>(
    `insert into auth.users (email) values ('b@example.com') returning id`,
  );
  alice = a.rows[0].id;
  bob = b.rows[0].id;
});

describe("settings, audit logs and rate limits are closed to browser roles", () => {
  for (const role of ["anon", "authenticated"] as const) {
    it(`${role} cannot read or write settings`, async () => {
      await denied(
        as(db, role, alice, () => db.query("select * from public.settings")),
      );
      await denied(
        as(db, role, alice, () =>
          db.query("update public.settings set value='1'"),
        ),
      );
    });
    it(`${role} cannot touch audit_logs`, async () => {
      await denied(
        as(db, role, alice, () => db.query("select * from public.audit_logs")),
      );
      await denied(
        as(db, role, alice, () =>
          db.query("insert into public.audit_logs(action) values ('x')"),
        ),
      );
    });
    it(`${role} cannot touch rate_limits or call rate_limit_hit`, async () => {
      await denied(
        as(db, role, alice, () => db.query("select * from public.rate_limits")),
      );
      await denied(
        as(db, role, alice, () =>
          db.query("select public.rate_limit_hit('k',60,5)"),
        ),
      );
    });
  }
});

describe("positive control", () => {
  it("service role CAN read and update settings (so the denials above are meaningful)", async () => {
    const r = await as(db, "service_role", null, () =>
      db.query("select key from public.settings"),
    );
    expect(r.rows.length).toBeGreaterThan(4);
    await as(db, "service_role", null, () =>
      db.query(
        "update public.settings set value='true' where key='shipping_fee_enabled'",
      ),
    );
  });
});

describe("public_settings view", () => {
  it("anon sees only the public keys", async () => {
    const r = await as(db, "anon", null, () =>
      db.query<{ key: string }>(
        "select key from public.public_settings order by key",
      ),
    );
    expect(r.rows.map((x) => x.key)).toEqual([
      "announcement_text",
      "bundle_tiers",
      "business_address",
      "business_email",
      "business_hours",
      "business_name",
      "business_phone",
      "currency",
      "delivery_days_max",
      "delivery_days_min",
      "free_shipping_threshold",
      "shipping_fee_amount",
      "shipping_fee_enabled",
      "store_name",
    ]);
  });
  it("never exposes ai settings", async () => {
    const r = await as(db, "anon", null, () =>
      db.query("select * from public.public_settings where key like 'ai%'"),
    );
    expect(r.rows).toHaveLength(0);
  });
});

describe("audit log is insert-only", () => {
  it("service role can insert but not update or delete", async () => {
    await as(db, "service_role", null, () =>
      db.query("insert into public.audit_logs(action) values ('login')"),
    );
    await denied(
      as(db, "service_role", null, () =>
        db.query("update public.audit_logs set action='x'"),
      ),
    );
    await denied(
      as(db, "service_role", null, () =>
        db.query("delete from public.audit_logs"),
      ),
    );
  });
});

describe("rate limiting", () => {
  it("allows up to the maximum then blocks", async () => {
    const hit = () =>
      as(db, "service_role", null, () =>
        db.query<{ rate_limit_hit: boolean }>(
          "select public.rate_limit_hit('ip:1.2.3.4',3600,3)",
        ),
      );
    const results = [];
    for (let i = 0; i < 5; i++)
      results.push((await hit()).rows[0].rate_limit_hit);
    expect(results).toEqual([true, true, true, false, false]);
  });
});

describe("customers", () => {
  it("signup creates a profile from metadata", async () => {
    const r = await db.query<{ full_name: string }>(
      "select full_name from public.customer_profiles where user_id=$1",
      [alice],
    );
    expect(r.rows[0].full_name).toBe("Alice");
  });
  it("anon sees no profiles or addresses", async () => {
    await denied(
      as(db, "anon", null, () =>
        db.query("select * from public.customer_profiles"),
      ),
    );
    await denied(
      as(db, "anon", null, () =>
        db.query("select * from public.customer_addresses"),
      ),
    );
  });
  it("a customer sees only their own profile", async () => {
    const r = await as(db, "authenticated", bob, () =>
      db.query("select user_id from public.customer_profiles"),
    );
    expect(r.rows).toHaveLength(1);
    expect((r.rows[0] as { user_id: string }).user_id).toBe(bob);
  });
  it("a customer cannot change another customer's profile", async () => {
    const r = await as(db, "authenticated", bob, () =>
      db.query(
        "update public.customer_profiles set full_name='hacked' where user_id=$1 returning user_id",
        [alice],
      ),
    );
    expect(r.rows).toHaveLength(0);
  });
  it("a customer can update only name and phone of their own profile", async () => {
    await as(db, "authenticated", alice, () =>
      db.query(
        "update public.customer_profiles set phone='+923001234567' where user_id=$1",
        [alice],
      ),
    );
    await denied(
      as(db, "authenticated", alice, () =>
        db.query(
          "update public.customer_profiles set user_id=$2 where user_id=$1",
          [alice, bob],
        ),
      ),
    );
  });
  it("addresses are private to their owner", async () => {
    await as(db, "authenticated", alice, () =>
      db.query(
        "insert into public.customer_addresses(user_id,city,address) values ($1,'Lahore','House 1')",
        [alice],
      ),
    );
    const mine = await as(db, "authenticated", alice, () =>
      db.query("select * from public.customer_addresses"),
    );
    const theirs = await as(db, "authenticated", bob, () =>
      db.query("select * from public.customer_addresses"),
    );
    expect(mine.rows).toHaveLength(1);
    expect(theirs.rows).toHaveLength(0);
    await denied(
      as(db, "authenticated", bob, () =>
        db.query(
          "insert into public.customer_addresses(user_id,city,address) values ($1,'Karachi','Spoof')",
          [alice],
        ),
      ),
    );
    const del = await as(db, "authenticated", bob, () =>
      db.query("delete from public.customer_addresses returning id"),
    );
    expect(del.rows).toHaveLength(0);
  });
});

describe("every public table has row level security on", () => {
  it("lists no table without RLS", async () => {
    const r = await db.query<{ relname: string }>(
      `select c.relname from pg_class c join pg_namespace n on n.oid=c.relnamespace
       where n.nspname='public' and c.relkind='r' and not c.relrowsecurity`,
    );
    expect(r.rows).toEqual([]);
  });
});

describe("server access (regression: permission denied for table)", () => {
  it("the service role can read and write every table in public", async () => {
    const t = await db.query<{ relname: string }>(
      `select c.relname from pg_class c join pg_namespace n on n.oid=c.relnamespace
       where n.nspname='public' and c.relkind='r' order by 1`,
    );
    expect(t.rows.length).toBeGreaterThanOrEqual(13);
    for (const { relname } of t.rows) {
      await as(db, "service_role", null, () =>
        db.query(`select * from public.${relname} limit 1`),
      );
    }
    await as(db, "service_role", null, () =>
      db.query("insert into public.audit_logs(action) values ('grant-check')"),
    );
  });
  it("browser roles still cannot read any table except a customer's own rows", async () => {
    const t = await db.query<{ relname: string }>(
      `select c.relname from pg_class c join pg_namespace n on n.oid=c.relnamespace
       where n.nspname='public' and c.relkind='r' and c.relname not in ('customer_profiles','customer_addresses') order by 1`,
    );
    for (const { relname } of t.rows) {
      await denied(
        as(db, "anon", null, () => db.query(`select * from public.${relname}`)),
      );
      await denied(
        as(db, "authenticated", null, () =>
          db.query(`select * from public.${relname}`),
        ),
      );
    }
  });
});
