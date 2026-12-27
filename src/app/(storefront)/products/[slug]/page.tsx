import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getProductBySlug, getSettings } from "@/modules/storefront/queries";
import { formatPkr } from "@/modules/catalog/helpers";
import { AddToCart } from "@/modules/cart/add-to-cart";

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

  const crumbs = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: siteUrl() },
      {
        "@type": "ListItem",
        position: 2,
        name: "Products",
        item: `${siteUrl()}/products`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: product.title,
        item: `${siteUrl()}/products/${product.slug}`,
      },
    ],
  };
  return (
    <main className="grid gap-10 md:grid-cols-2">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(crumbs).replace(/</g, "\\u003c"),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <div className="space-y-2">
        {images.length === 0 && (
          <div className="aspect-square rounded-xl bg-[var(--soft)]" />
        )}
        {images.map((img, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={img.url}
            src={img.url}
            alt={img.alt ?? product.title}
            loading={i === 0 ? "eager" : "lazy"}
            className="w-full rounded-xl"
          />
        ))}
      </div>
      <div className="space-y-4">
        <h1 className="text-3xl font-bold tracking-tight">{product.title}</h1>
        {variants.some(
          (v) =>
            v.compare_at_price !== null && v.compare_at_price > v.selling_price,
        ) && (
          <p className="text-sm text-neutral-500">
            {variants
              .filter(
                (v) =>
                  v.compare_at_price !== null &&
                  v.compare_at_price > v.selling_price,
              )
              .map((v) => (
                <s key={v.id} className="mr-2">
                  {formatPkr(v.compare_at_price as number)}
                </s>
              ))}
          </p>
        )}
        <AddToCart
          variants={variants.map((v) => ({
            id: v.id,
            label:
              Object.entries(v.options)
                .map(([k, val]) => `${k}: ${val}`)
                .join(", ") || "Standard",
            price: formatPkr(v.selling_price),
            available: v.is_available,
          }))}
        />
        <p className="rounded-xl bg-[var(--soft)] p-4 text-sm text-neutral-700">
          {settings?.shipping_fee_enabled
            ? `Shipping: ${formatPkr(settings.shipping_fee_amount)}.`
            : "Free shipping."}{" "}
          Cash on delivery. We confirm every order by phone.
        </p>
        {product.description && (
          <div className="whitespace-pre-line text-neutral-800">
            {product.description}
          </div>
        )}
      </div>
    </main>
  );
}
