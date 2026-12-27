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
      <section className="rounded-2xl bg-[var(--soft)] px-6 py-12 md:px-12 md:py-16">
        <h1 className="max-w-xl text-3xl font-bold tracking-tight md:text-5xl">
          Gym and fitness products
        </h1>
        <p className="mt-3 max-w-md text-neutral-600">
          Quality gear delivered to your door. Pay cash on delivery anywhere in
          Pakistan.
        </p>
        <Link href="/products" className="btn mt-6">
          Shop all products
        </Link>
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
