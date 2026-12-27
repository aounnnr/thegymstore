import Link from "next/link";
import {
  getCategories,
  getSettings,
  listProducts,
} from "@/modules/storefront/queries";
import { ProductGrid } from "@/modules/storefront/product-card";

export async function generateMetadata() {
  const s = await getSettings().catch(() => null);
  const name = s?.store_name ?? "TheGYMStore";
  return {
    title: { absolute: `${name} | Gym and fitness products in Pakistan` },
    description: `Shop gym and fitness products online at ${name}. Cash on delivery across Pakistan.`,
  };
}

export default async function Home() {
  const [products, categories] = await Promise.all([
    listProducts({ limit: 12 }).catch(() => null),
    getCategories().catch(() => []),
  ]);
  return (
    <main className="space-y-10">
      <section className="relative overflow-hidden rounded-xl border border-[var(--line)] bg-black">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/brand/hero.jpg"
          alt=""
          className="absolute inset-y-0 left-0 hidden h-full w-auto opacity-90 md:block"
        />
        <div className="absolute inset-0 hidden bg-gradient-to-r from-transparent via-black/60 to-black md:block" />
        <div className="relative flex flex-col items-start gap-5 px-6 py-12 md:ml-[42%] md:px-12 md:py-24">
          <span className="inline-flex items-center gap-2 rounded-sm border border-[var(--line)] bg-[var(--soft)] px-3 py-1 text-xs font-semibold uppercase tracking-wider">
            <span className="h-2 w-2 rounded-full bg-[var(--brand)]" />
            Nationwide delivery and COD across Pakistan
          </span>
          <h1 className="text-4xl leading-none md:text-7xl">
            Built for your next level.
          </h1>
          <p className="max-w-md text-[var(--muted)]">
            Premium fitness gear. Better performance. Stronger you.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/products" className="btn">
              Shop now
            </Link>
            <Link href="/track" className="btn-ghost">
              Track your order
            </Link>
          </div>
        </div>
      </section>
      {categories.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-3xl">Shop by category</h2>
          <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
            {categories.slice(0, 10).map((c) => (
              <li key={c.id}>
                <Link
                  href={`/products?category=${c.slug}`}
                  className="group flex items-center justify-between gap-2 rounded-xl border border-[var(--line)] bg-[var(--soft)] p-4 font-semibold transition hover:-translate-y-1 hover:border-[var(--brand)]"
                >
                  {c.name}
                  <span
                    className="text-[var(--muted)] group-hover:text-[var(--brand)]"
                    aria-hidden="true"
                  >
                    →
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      <section className="space-y-4">
        <h2 className="text-3xl">Latest products</h2>
        {products === null ? (
          <p role="alert" className="text-red-600">
            We could not load products right now. Please try again in a moment.
          </p>
        ) : (
          <>
            <ProductGrid products={products} />
            <Link href="/products" className="btn-ghost">
              See all products
            </Link>
          </>
        )}
      </section>
    </main>
  );
}
