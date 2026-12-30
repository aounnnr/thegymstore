import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import {
  getProductBySlug,
  getReviews,
  getSettings,
} from "@/modules/storefront/queries";
import { deliveryWindow } from "@/modules/cart/delivery";
import { ProductGallery } from "@/components/store/product-gallery";
import { getCustomer } from "@/lib/customer";
import { reviewAccess } from "@/modules/reviews/eligibility";
import { ReviewForm } from "./review-form";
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
  const delivery = settings
    ? deliveryWindow(
        new Date(),
        settings.deliveryDays.min,
        settings.deliveryDays.max,
      )
    : null;
  const reviews = await getReviews(product.id).catch(() => []);
  const customer = await getCustomer();
  const access = await reviewAccess(customer?.id ?? null, product.id).catch(
    () => ({ state: "not_buyer" }) as const,
  );
  const avg = reviews.length
    ? reviews.reduce((n, r) => n + r.rating, 0) / reviews.length
    : 0;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.title,
    description:
      product.meta_description || plain(product.description, 300) || undefined,
    image: images.map((i) => i.url),
    url: `${siteUrl()}/products/${product.slug}`,
    ...(reviews.length
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: avg.toFixed(1),
            reviewCount: reviews.length,
          },
        }
      : {}),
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
      <ProductGallery images={images} title={product.title} />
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
        {product.benefits && product.benefits.length > 0 && (
          <ul className="space-y-1.5 text-sm text-neutral-800">
            {product.benefits.map((b) => (
              <li key={b} className="flex gap-2">
                <span aria-hidden="true" className="text-green-500">
                  ✓
                </span>
                {b}
              </li>
            ))}
          </ul>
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
        <div className="space-y-1.5 rounded-xl bg-[var(--soft)] p-4 text-sm text-neutral-700">
          <p>
            <strong>Shipping:</strong>{" "}
            {settings?.shipping_fee_enabled
              ? formatPkr(settings.shipping_fee_amount)
              : "Free"}
            {settings?.shipping_fee_enabled &&
            settings.offers.freeShippingThreshold > 0
              ? `. Free on orders of ${formatPkr(settings.offers.freeShippingThreshold)} or more.`
              : "."}
          </p>
          {delivery && (
            <p>
              <strong>Estimated delivery:</strong> {delivery}, after we confirm
              your order by phone.
            </p>
          )}
          {settings && settings.offers.tiers.length > 0 && (
            <p>
              <strong>Bundle and save:</strong>{" "}
              {settings.offers.tiers
                .map((t) => `buy ${t.min_qty}+ items, save ${t.percent}%`)
                .join("; ")}
              .
            </p>
          )}
          <p>Cash on delivery. No other charges.</p>
        </div>
        {product.description && (
          <div className="whitespace-pre-line text-neutral-800">
            {product.description}
          </div>
        )}
      </div>
      <section className="space-y-4 md:col-span-2">
        <h2 className="text-xl font-bold">
          Customer reviews
          {reviews.length > 0 && (
            <span className="ml-2 text-sm font-normal text-neutral-600">
              {avg.toFixed(1)} / 5 from {reviews.length} verified buyer
              {reviews.length > 1 ? "s" : ""}
            </span>
          )}
        </h2>
        {reviews.length === 0 && (
          <p className="text-sm text-neutral-600">No reviews yet.</p>
        )}
        {reviews.map((r) => (
          <div key={r.id} className="border-b border-neutral-200 pb-3 text-sm">
            <div>
              {"★".repeat(r.rating)}
              {"☆".repeat(5 - r.rating)}{" "}
              <span className="text-neutral-600">{r.customer_name}</span>
            </div>
            <p className="whitespace-pre-line">{r.body}</p>
          </div>
        ))}
        {access.state === "can_review" && <ReviewForm productId={product.id} />}
        {access.state === "reviewed" && (
          <p className="text-sm text-neutral-600">
            Thanks, you have already reviewed this product.
          </p>
        )}
        {access.state === "guest" && (
          <p className="text-sm text-neutral-600">
            Bought this with an account?{" "}
            <Link
              href={`/account/login?next=${encodeURIComponent(`/products/${product.slug}`)}`}
              className="underline"
            >
              Log in
            </Link>{" "}
            to write a review.
          </p>
        )}
      </section>
    </main>
  );
}
