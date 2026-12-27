import Link from "next/link";
import { formatPkr } from "@/modules/catalog/helpers";
import type { StoreProduct } from "./queries";

export function ProductGrid({ products }: { products: StoreProduct[] }) {
  if (!products.length)
    return <p className="text-neutral-500">No products found.</p>;
  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-4">
      {products.map((p) => (
        <li key={p.id}>
          <Link href={`/products/${p.slug}`} className="group block space-y-3">
            <div className="aspect-square overflow-hidden rounded-xl bg-[var(--soft)]">
              {p.image && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={p.image.url}
                  alt={p.image.alt ?? p.title}
                  loading="lazy"
                  className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                />
              )}
            </div>
            <h3 className="text-sm font-medium leading-snug group-hover:underline">
              {p.title}
            </h3>
            <p className="text-sm font-semibold">
              {p.price_from === null
                ? "Out of stock"
                : `From ${formatPkr(p.price_from)}`}
            </p>
          </Link>
        </li>
      ))}
    </ul>
  );
}
