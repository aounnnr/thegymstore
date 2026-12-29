import Link from "next/link";
import { Icon } from "@/components/store/icon";
import { formatPkr } from "@/modules/catalog/helpers";
import { QuickAdd } from "@/modules/cart/quick-add";
import { LiquidHeart } from "@/components/fx/liquid-heart";
import { TiltCard } from "@/components/fx/tilt-card";
import type { StoreProduct } from "./queries";

const plain = (s: string, n: number) =>
  s.replace(/\s+/g, " ").trim().slice(0, n);

export function ProductCard({
  p,
  describe = false,
}: {
  p: StoreProduct;
  describe?: boolean;
}) {
  const off =
    p.compare_at_price !== null && p.price_from !== null
      ? Math.round((1 - p.price_from / p.compare_at_price) * 100)
      : 0;
  return (
    <TiltCard className="h-full">
      <article className="group flex h-full flex-col overflow-hidden rounded-md border border-outline-variant bg-surface-container transition-transform duration-card-lift ease-card-lift hover:-translate-y-1 hover:border-primary">
        <Link
          href={`/products/${p.slug}`}
          className="relative block aspect-square overflow-hidden bg-surface-container-high"
        >
          {p.image && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={p.image.url}
              alt={p.image.alt ?? p.title}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-card-lift ease-card-lift group-hover:scale-105"
            />
          )}
          {off > 0 && (
            <span
              role="status"
              className="absolute left-3 top-3 inline-flex items-center justify-center rounded-sm border border-primary bg-athletic-red-tint px-2.5 py-1 font-label text-label-sm uppercase tracking-wider text-on-primary-container"
            >
              -{off}% OFF
            </span>
          )}
        </Link>
        <LiquidHeart
          slug={p.slug}
          title={p.title}
          className="absolute right-3 top-3 z-10"
        />
        <div className="flex flex-1 flex-col gap-3 p-5">
          <h3 className="font-title text-title-md text-on-surface">
            <Link href={`/products/${p.slug}`}>{p.title}</Link>
          </h3>
          {describe && p.description && (
            <p className="font-body text-body-sm text-on-surface-variant">
              {plain(p.description, 90)}
            </p>
          )}
          <div className="flex items-baseline gap-2.5">
            {p.price_from === null ? (
              <span className="font-mono text-mono-md text-on-surface-variant">
                Out of stock
              </span>
            ) : (
              <>
                <span className="font-mono text-mono-md tabular-nums text-on-surface">
                  {formatPkr(p.price_from)}
                </span>
                {p.compare_at_price !== null && (
                  <span className="font-mono text-mono-sm tabular-nums text-on-surface-variant line-through">
                    {formatPkr(p.compare_at_price)}
                  </span>
                )}
              </>
            )}
          </div>
          <footer className="mt-auto flex items-center gap-2 pt-3">
            <QuickAdd
              variantId={p.quick_variant_id}
              slug={p.slug}
              soldOut={p.price_from === null}
            />
            <Link
              href={`/products/${p.slug}`}
              aria-label={`View ${p.title}`}
              className="inline-flex h-10 w-10 items-center justify-center rounded border border-outline-variant bg-surface-container-high text-on-surface-variant hover:border-primary hover:text-primary"
            >
              <Icon name="visibility" size={18} />
            </Link>
          </footer>
        </div>
      </article>
    </TiltCard>
  );
}

export function ProductGrid({
  products,
  columns = 4,
  describe = false,
}: {
  products: StoreProduct[];
  columns?: 3 | 4;
  describe?: boolean;
}) {
  if (!products.length)
    return <p className="text-on-surface-variant">No products found.</p>;
  return (
    <ul
      className={`grid grid-cols-1 items-stretch gap-gutter-lg sm:grid-cols-2 ${columns === 3 ? "md:grid-cols-3" : "lg:grid-cols-4"}`}
    >
      {products.map((p) => (
        <li key={p.id} className="flex flex-col [&>article]:flex-1">
          <ProductCard p={p} describe={describe} />
        </li>
      ))}
    </ul>
  );
}
