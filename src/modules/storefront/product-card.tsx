import Link from "next/link";
import { formatPkr } from "@/modules/catalog/helpers";
import type { StoreProduct } from "./queries";

export function ProductGrid({ products }: { products: StoreProduct[] }) {
  if (!products.length)
    return <p className="text-neutral-500">No products found.</p>;
  return (
    <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
      {products.map((p) => (
        <li key={p.id}>
          <Link href={`/products/${p.slug}`} className="block space-y-2">
            <div className="aspect-square overflow-hidden rounded bg-neutral-100">
              {p.image && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={p.image.url}
                  alt={p.image.alt ?? p.title}
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              )}
            </div>
            <h3 className="text-sm font-medium">{p.title}</h3>
            <p className="text-sm text-neutral-700">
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
