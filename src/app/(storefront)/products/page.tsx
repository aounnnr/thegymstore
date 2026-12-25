import Link from "next/link";
import type { Metadata } from "next";
import { getCategories, listProducts } from "@/modules/storefront/queries";
import { ProductGrid } from "@/modules/storefront/product-card";

type Search = { category?: string; q?: string; sort?: string };

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<Search>;
}): Promise<Metadata> {
  const sp = await searchParams;
  const category = sp.category
    ? (await getCategories().catch(() => [])).find(
        (c) => c.slug === sp.category,
      )
    : undefined;
  const searchOrSort = Boolean(sp.q || sp.sort);
  return {
    title: category ? category.name : "All products",
    description: category
      ? `Shop ${category.name} online. Cash on delivery across Pakistan.`
      : "Browse all gym and fitness products. Cash on delivery across Pakistan.",
    alternates: {
      canonical: category ? `/products?category=${category.slug}` : "/products",
    },
    // Search and sort views duplicate the main list; category pages are real landing pages and stay indexable.
    robots: searchOrSort ? { index: false, follow: true } : undefined,
  };
}

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  const sp = await searchParams;
  const categories = await getCategories().catch(() => []);
  const active = categories.find((c) => c.slug === sp.category);
  const sort = ["price_asc", "price_desc"].includes(sp.sort ?? "")
    ? sp.sort
    : undefined;
  const products = await listProducts({
    categoryId: active?.id,
    q: sp.q?.slice(0, 60),
    sort,
  }).catch(() => null);

  return (
    <main className="space-y-4">
      <h1 className="text-2xl font-semibold">
        {active ? active.name : "All products"}
      </h1>
      <form className="flex flex-wrap gap-2 text-sm">
        {active && <input type="hidden" name="category" value={active.slug} />}
        <input
          name="q"
          defaultValue={sp.q}
          placeholder="Search products"
          aria-label="Search products"
          className="rounded border border-neutral-300 px-2 py-1"
        />
        <select
          name="sort"
          defaultValue={sort ?? ""}
          aria-label="Sort"
          className="rounded border border-neutral-300 px-2 py-1"
        >
          <option value="">Newest</option>
          <option value="price_asc">Price: low to high</option>
          <option value="price_desc">Price: high to low</option>
        </select>
        <button className="rounded border px-3 py-1">Apply</button>
        {(sp.q || sp.category || sort) && (
          <Link href="/products" className="px-2 py-1 underline">
            Clear
          </Link>
        )}
      </form>
      {products === null ? (
        <p role="alert" className="text-red-600">
          We could not load products right now. Please try again in a moment.
        </p>
      ) : (
        <ProductGrid products={products} />
      )}
    </main>
  );
}
