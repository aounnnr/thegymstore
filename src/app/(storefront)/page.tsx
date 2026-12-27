import Link from "next/link";
import { getSettings, listProducts } from "@/modules/storefront/queries";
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
  const products = await listProducts({ limit: 12 }).catch(() => null);
  return (
    <main className="space-y-10">
      <section className="relative overflow-hidden rounded-2xl bg-black text-white">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/brand/hero.jpg"
          alt=""
          className="absolute inset-y-0 left-0 hidden h-full w-auto md:block"
        />
        <div className="relative px-6 py-12 md:ml-[34%] md:px-10 md:py-20">
          <h1 className="text-3xl font-black uppercase italic tracking-tight md:text-5xl">
            Train <span className="text-[var(--brand)]">•</span> Fit{" "}
            <span className="text-[var(--brand)]">•</span> Live better
          </h1>
          <p className="mt-3 max-w-md text-neutral-300">
            Premium fitness gear, trusted quality, fast delivery across
            Pakistan. Pay cash on delivery.
          </p>
          <Link href="/products" className="btn mt-6">
            Shop all products
          </Link>
        </div>
      </section>
      <section className="space-y-4">
        <h2 className="text-xl font-semibold">Latest products</h2>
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
