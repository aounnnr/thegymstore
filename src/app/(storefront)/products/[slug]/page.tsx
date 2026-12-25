import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getProductBySlug, getSettings } from "@/modules/storefront/queries";
import { formatPkr } from "@/modules/catalog/helpers";

type Props = { params: Promise<{ slug: string }> };
const siteUrl = () =>
  (process.env.SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
const plain = (s: string, n: number) =>
  s.replace(/\s+/g, " ").trim().slice(0, n);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const found = await getProductBySlug(slug).catch(() => null);
  if (!found) return { title: "Product not found", robots: { index: false } };
  const { product, images } = found;
  const title = product.seo_title || product.title;
  const description =
    product.meta_description ||
    plain(product.description, 155) ||
    `${product.title}. Cash on delivery across Pakistan.`;
  return {
    title,
    description,
    alternates: { canonical: `/products/${product.slug}` },
    openGraph: {
      type: "website",
      title,
      description,
      url: `${siteUrl()}/products/${product.slug}`,
      images: images[0] ? [{ url: images[0].url }] : undefined,
    },
    twitter: {
      card: images[0] ? "summary_large_image" : "summary",
      title,
      description,
    },
  };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const [found, settings] = await Promise.all([
    getProductBySlug(slug).catch(() => "error" as const),
    getSettings().catch(() => null),
  ]);
  if (found === "error")
    return (
      <p role="alert" className="text-red-600">
        We could not load this product right now. Please try again in a moment.
      </p>
    );
  if (!found) notFound();
  const { product, variants, images } = found;
  const available = variants.filter((v) => v.is_available);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.title,
    description:
      product.meta_description || plain(product.description, 300) || undefined,
    image: images.map((i) => i.url),
    url: `${siteUrl()}/products/${product.slug}`,
    offers: variants.map((v) => ({
      "@type": "Offer",
      priceCurrency: "PKR",
      price: v.selling_price.toFixed(2),
      availability: v.is_available
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
      url: `${siteUrl()}/products/${product.slug}`,
    })),
  };

  return (
    <main className="grid gap-8 md:grid-cols-2">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <div className="space-y-2">
        {images.length === 0 && (
          <div className="aspect-square rounded bg-neutral-100" />
        )}
        {images.map((img, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={img.url}
            src={img.url}
            alt={img.alt ?? product.title}
            loading={i === 0 ? "eager" : "lazy"}
            className="w-full rounded"
          />
        ))}
      </div>
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold">{product.title}</h1>
        <ul className="space-y-2">
          {variants.map((v) => {
            const opts = Object.entries(v.options)
              .map(([k, val]) => `${k}: ${val}`)
              .join(", ");
            return (
              <li
                key={v.id}
                className="flex items-center justify-between rounded border p-2 text-sm"
              >
                <span>{opts || "Standard"}</span>
                <span className="text-right">
                  {v.compare_at_price !== null && (
                    <s className="mr-2 text-neutral-400">
                      {formatPkr(v.compare_at_price)}
                    </s>
                  )}
                  <strong>{formatPkr(v.selling_price)}</strong>
                  {!v.is_available && (
                    <span className="ml-2 text-red-600">Out of stock</span>
                  )}
                </span>
              </li>
            );
          })}
        </ul>
        {available.length > 0 && (
          <p className="rounded bg-neutral-50 p-3 text-sm text-neutral-700">
            Online ordering is opening soon.{" "}
            {settings?.shipping_fee_enabled
              ? `Shipping: ${formatPkr(settings.shipping_fee_amount)}.`
              : "Free shipping."}{" "}
            Cash on delivery.
          </p>
        )}
        {product.description && (
          <div className="whitespace-pre-line text-neutral-800">
            {product.description}
          </div>
        )}
      </div>
    </main>
  );
}
