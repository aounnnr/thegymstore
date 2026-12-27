import { describe, it, expect } from "vitest";
import {
  slugify,
  parseOptions,
  formatOptions,
  parseTags,
  unitMargin,
  checkImage,
  formatPkr,
} from "./helpers";
import { productSchema, variantSchema, categorySchema } from "./schemas";

describe("helpers", () => {
  it("slugifies", () => {
    expect(slugify("  Pro Gym Shirt – Dry-Fit! ")).toBe(
      "pro-gym-shirt-dry-fit",
    );
    expect(slugify("!!!")).toBe("");
  });
  it("parses and formats variant options", () => {
    expect(parseOptions("Size=M, Color = Black\nfoo, =x, y=")).toEqual({
      Size: "M",
      Color: "Black",
    });
    expect(formatOptions({ Size: "M", Color: "Black" })).toBe(
      "Size=M, Color=Black",
    );
  });
  it("cleans tags", () => {
    expect(parseTags(" Cotton, cotton ,GYM,, ")).toEqual(["cotton", "gym"]);
  });
  it("computes unit margin", () => {
    expect(unitMargin(1500, 1000)).toEqual({ amount: 500, percent: 33.3 });
    expect(unitMargin(1500, null)).toBeNull();
    expect(unitMargin(0, 100)).toBeNull();
  });
  it("validates images", () => {
    expect(checkImage({ type: "image/png", size: 1000 })).toBeNull();
    expect(checkImage({ type: "image/gif", size: 1000 })).toMatch(/JPG/);
    expect(checkImage({ type: "image/png", size: 5 * 1024 * 1024 })).toMatch(
      /large/,
    );
    expect(checkImage({ type: "image/png", size: 0 })).toMatch(/Choose/);
  });
  it("formats PKR", () => expect(formatPkr("1500.00")).toBe("PKR 1,500"));
});

describe("productSchema", () => {
  const base = {
    title: "Gym Shirt",
    slug: "",
    description: "",
    status: "draft",
    category_id: "",
    tags: "A, b",
    seo_title: "",
    meta_description: "",
    supplier_name: "HHC",
    supplier_reference: "",
    fulfillment_notes: "",
  };
  it("fills the slug from the title and normalises fields", () => {
    const r = productSchema.parse(base);
    expect(r.slug).toBe("gym-shirt");
    expect(r.tags).toEqual(["a", "b"]);
    expect(r.category_id).toBeNull();
    expect(r.seo_title).toBeNull();
  });
  it("accepts the short Add product form (title and supplier only) with defaults", () => {
    const r = productSchema.safeParse({
      title: "Gym Shirt",
      supplier_name: "HHC",
      status: "draft",
    });
    expect(r.success).toBe(true);
    if (r.success)
      expect(r.data).toMatchObject({
        slug: "gym-shirt",
        description: "",
        tags: [],
        category_id: null,
        seo_title: null,
        supplier_name: "HHC",
      });
  });
  it("still requires a title and a valid status even when other fields are missing", () => {
    expect(
      productSchema.safeParse({ supplier_name: "HHC", status: "draft" })
        .success,
    ).toBe(false);
    expect(productSchema.safeParse({ title: "Gym Shirt" }).success).toBe(false);
  });
  it("rejects short titles and unknown status", () => {
    expect(productSchema.safeParse({ ...base, title: "ab" }).success).toBe(
      false,
    );
    expect(productSchema.safeParse({ ...base, status: "live" }).success).toBe(
      false,
    );
    expect(
      productSchema.safeParse({ ...base, category_id: "nope" }).success,
    ).toBe(false);
  });
});

describe("variantSchema", () => {
  const base = {
    options: "Size=M",
    sku: "",
    selling_price: "1,500",
    compare_at_price: "",
    supplier_cost: "900",
    weight_grams: "300",
    is_available: "on",
  };
  it("parses money and checkbox", () => {
    const r = variantSchema.parse(base);
    expect(r).toMatchObject({
      selling_price: 1500,
      supplier_cost: 900,
      weight_grams: 300,
      is_available: true,
      compare_at_price: null,
      sku: null,
    });
    expect(
      variantSchema.parse({ ...base, is_available: undefined }).is_available,
    ).toBe(false);
  });
  it("rejects missing, negative or silly prices", () => {
    expect(
      variantSchema.safeParse({ ...base, selling_price: "" }).success,
    ).toBe(false);
    expect(
      variantSchema.safeParse({ ...base, selling_price: "-5" }).success,
    ).toBe(false);
    expect(
      variantSchema.safeParse({ ...base, selling_price: "abc" }).success,
    ).toBe(false);
    expect(
      variantSchema.safeParse({ ...base, weight_grams: "1.5" }).success,
    ).toBe(false);
  });
  it("requires compare-at to be higher than the price", () => {
    expect(
      variantSchema.safeParse({ ...base, compare_at_price: "1000" }).success,
    ).toBe(false);
    expect(
      variantSchema.safeParse({ ...base, compare_at_price: "2000" }).success,
    ).toBe(true);
  });
});

describe("categorySchema", () => {
  it("builds a slug from the name", () => {
    expect(
      categorySchema.parse({ name: "Gym Wear", slug: "", sort_order: "2" }),
    ).toMatchObject({ slug: "gym-wear", sort_order: 2 });
    expect(categorySchema.safeParse({ name: "", slug: "" }).success).toBe(
      false,
    );
  });
});
