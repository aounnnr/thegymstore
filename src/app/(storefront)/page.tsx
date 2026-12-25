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
    <main className="space-y-6">
      <h1 className="text-3xl font-semibold">Gym and fitness products</h1>
      <p className="text-neutral-600">Cash on delivery across Pakistan.</p>
      {products === null ? (
        <p role="alert" className="text-red-600">
          We could not load products right now. Please try again in a moment.
        </p>
      ) : (
        <>
          <ProductGrid products={products} />
          <Link href="/products" className="inline-block underline">
            See all products
          </Link>
        </>
      )}
    </main>
  );
}
