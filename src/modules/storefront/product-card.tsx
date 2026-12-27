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
          <Link
            href={`/products/${p.slug}`}
            className="group block overflow-hidden rounded-xl border border-[var(--line)] bg-[var(--soft)] transition hover:-translate-y-1 hover:border-[var(--brand)]"
          >
            <div className="aspect-square overflow-hidden bg-[var(--soft-high)]">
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
            <div className="space-y-2 p-4">
              <h3 className="font-semibold leading-snug">{p.title}</h3>
              <p className="font-mono-price text-sm">
                {p.price_from === null ? (
                  <span className="text-[var(--muted)]">Out of stock</span>
                ) : (
                  `From ${formatPkr(p.price_from)}`
                )}
              </p>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
