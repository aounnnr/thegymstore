import Link from "next/link";
import { Magnetic } from "@/components/fx/magnetic";
import { Icon } from "@/components/store/icon";
import { publicImageUrl } from "@/modules/catalog/public-urls";
import {
  getCategories,
  getSettings,
  listProducts,
} from "@/modules/storefront/queries";
import { ProductGrid } from "@/modules/storefront/product-card";

export async function generateMetadata() {
  const s = await getSettings().catch(() => null);
  const name = s?.store_name ?? "TheGYMStore";
  return {
    title: { absolute: `${name} | Gym and fitness products in Pakistan` },
    description: `Shop gym and fitness products online at ${name}. Cash on delivery across Pakistan.`,
  };
}

// Category photos from the design. Matched by words in the category name; others get a plain tile.
const CATEGORY_IMAGES: [RegExp, string][] = [
  [/access|belt|strap|glove/i, "/design/cat-accessories.webp"],
  [
    /equip|dumbbell|weight|kettle|barbell|bench|rack/i,
    "/design/cat-equipment.webp",
  ],
  [
    /essential|shaker|bottle|supplement|nutrition/i,
    "/design/cat-essentials.webp",
  ],
  [/train|rope|band|mat|cardio|yoga/i, "/design/cat-training.webp"],
  [/sport|bag|duffel|wear/i, "/design/cat-sports.webp"],
];
const imageFor = (c: { name: string; image_path: string | null }) =>
  c.image_path
    ? publicImageUrl(c.image_path)
    : (CATEGORY_IMAGES.find(([re]) => re.test(c.name))?.[1] ?? null);

const btnPrimary =
  "inline-flex items-center justify-center gap-2 rounded bg-primary px-7 py-3.5 font-label text-label-lg uppercase tracking-wider text-on-primary transition-transform duration-state-change ease-state-change hover:bg-athletic-red-hover active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface";

function SectionHead({
  title,
  sub,
  right,
}: {
  title: string;
  sub: string;
  right?: React.ReactNode;
}) {
  return (
    <div className="mb-gutter-xl flex flex-col justify-between gap-gutter-md sm:flex-row sm:items-end">
      <div className="flex flex-col gap-2">
        <h2 className="font-headline text-headline-lg-mobile uppercase tracking-tight text-on-surface sm:text-headline-lg">
          {title}
        </h2>
        <p className="font-body text-body-md text-on-surface-variant">{sub}</p>
      </div>
      {right}
    </div>
  );
}

const WHY = [
  [
    "fitness_center",
    "Everyday Training Gear",
    "Gym and conditioning gear for home workouts and the gym.",
  ],
  [
    "payments",
    "Cash on Delivery",
    "Pay in cash when your order arrives. Nothing is charged online.",
  ],
  [
    "local_shipping",
    "Delivery Across Pakistan",
    "Orders are dispatched to cities nationwide.",
  ],
  [
    "support_agent",
    "Customer Support",
    "Ask our chat assistant or track your order any time.",
  ],
  [
    "call",
    "Confirmed by Phone",
    "We call to confirm every order before it ships.",
  ],
] as const;

export default async function Home() {
  const [products, categories] = await Promise.all([
    listProducts({ limit: 7 }).catch(() => null),
    getCategories().catch(() => []),
  ]);
  const featured = products?.slice(0, 4) ?? [];
  const arrivals = products?.slice(4, 7) ?? [];
  const site = (process.env.SITE_URL ?? "http://localhost:3000").replace(
    /\/$/,
    "",
  );
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: "TheGYMStore",
      url: site,
      areaServed: "PK",
    },
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: "TheGYMStore",
      url: site,
      potentialAction: {
        "@type": "SearchAction",
        target: `${site}/products?q={search_term_string}`,
        "query-input": "required name=search_term_string",
      },
    },
  ];
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <section className="ambient relative -mt-16 flex min-h-[calc(100svh-4rem)] items-center overflow-hidden border-b border-outline-variant bg-surface pt-16 sm:-mt-20 sm:min-h-[calc(100svh-5rem)] sm:pt-20">
        <div className="absolute inset-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/design/hero.webp"
            alt=""
            className="animate-hero-bg h-full w-full object-cover object-center opacity-85"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-surface via-surface/85 to-surface/25" />
          <div className="absolute inset-0 bg-gradient-to-t from-surface via-transparent to-surface/40" />
        </div>
        <div className="relative mx-auto w-full max-w-7xl px-gutter-md py-section-sm sm:px-gutter-lg sm:py-section lg:py-28">
          <div className="flex max-w-2xl flex-col gap-gutter-lg">
            <h1 className="animate-hero-2 text-balance font-display text-display-xl-mobile uppercase tracking-tight text-on-surface sm:text-display-lg md:text-display-xl">
              BUILT FOR YOUR NEXT LEVEL.
            </h1>
            <p className="animate-hero-1 font-label text-label-sm uppercase tracking-wider text-on-surface">
              Nationwide Delivery &amp; COD Across Pakistan
            </p>
            <p className="animate-hero-3 max-w-prose text-pretty font-body text-body-lg text-on-surface-variant">
              Strength and conditioning gear for your home gym and your
              training.
            </p>
            <div className="animate-hero-4 flex flex-wrap items-center gap-gutter-md pt-2">
              <Magnetic>
                <Link href="/products" className={btnPrimary}>
                  SHOP NOW
                  <Icon name="arrow_forward" size={18} />
                </Link>
              </Magnetic>
              <Link
                href="/#categories"
                className="inline-flex items-center justify-center gap-2 glass rounded px-7 py-3.5 font-label text-label-lg uppercase tracking-wider text-on-surface transition-transform duration-state-change ease-state-change hover:border-on-surface hover:bg-surface-container-high active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                EXPLORE COLLECTION
              </Link>
            </div>
          </div>
        </div>
      </section>

      {categories.length > 0 && (
        <section
          id="categories"
          className="mx-auto max-w-7xl px-gutter-md py-section-sm sm:px-gutter-lg sm:py-section"
        >
          <SectionHead
            title="Shop by Category"
            sub="Training equipment for home gyms and studios."
            right={
              <Link
                href="/products"
                className="inline-flex items-center gap-1.5 font-label text-label-lg text-on-surface transition-colors duration-state-change hover:text-primary"
              >
                View All Gear
                <Icon name="arrow_forward" size={18} />
              </Link>
            }
          />
          <div className="grid grid-cols-1 items-stretch gap-gutter-md sm:grid-cols-2 lg:grid-cols-5">
            {categories.slice(0, 5).map((c) => {
              const img = imageFor(c);
              return (
                <Link
                  key={c.id}
                  href={`/products?category=${c.slug}`}
                  className="group flex flex-col overflow-hidden rounded-md border border-outline-variant bg-surface-container transition-transform duration-card-lift ease-card-lift hover:-translate-y-1 hover:border-primary"
                >
                  <div className="flex aspect-square items-center justify-center overflow-hidden bg-surface-container-high">
                    {img ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={img}
                        alt={c.name}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-card-lift ease-card-lift group-hover:scale-105"
                      />
                    ) : (
                      <Icon
                        name="fitness_center"
                        size={48}
                        className="text-outline"
                      />
                    )}
                  </div>
                  <div className="flex items-center justify-between gap-2 p-4">
                    <h3 className="font-title text-title-md text-on-surface">
                      {c.name}
                    </h3>
                    <Icon
                      name="arrow_forward"
                      size={18}
                      className="text-on-surface-variant group-hover:text-primary"
                    />
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      <section
        id="best-sellers"
        className="mx-auto max-w-7xl border-t border-outline-variant px-gutter-md py-section-sm sm:px-gutter-lg sm:py-section"
      >
        <SectionHead
          title="Featured Products"
          sub="Top picks from the store, ready to ship across Pakistan."
          right={
            <span className="font-label text-label-md uppercase tracking-wider text-on-surface-variant">
              {featured.length} Featured Products
            </span>
          }
        />
        {products === null ? (
          <p role="alert" className="text-red-400">
            We could not load products right now. Please try again in a moment.
          </p>
        ) : (
          <ProductGrid products={featured} />
        )}
      </section>

      <section className="relative overflow-hidden border-y border-outline-variant bg-surface-container">
        <div className="absolute inset-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/design/banner.webp"
            alt=""
            loading="lazy"
            className="h-full w-full object-cover object-center opacity-70"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-surface via-surface/85 to-surface/30" />
        </div>
        <div className="relative mx-auto max-w-7xl px-gutter-md py-section-sm sm:px-gutter-lg sm:py-section">
          <div className="flex max-w-xl flex-col gap-gutter-md">
            <h2 className="text-balance font-display text-display-lg-mobile uppercase tracking-tight text-on-surface sm:text-display-lg">
              UPGRADE YOUR TRAINING GAME.
            </h2>
            <p className="text-pretty font-body text-body-lg text-on-surface-variant">
              Outfitting a personal garage gym or a studio? Browse the full
              range of strength and conditioning gear.
            </p>
            <div className="pt-2">
              <Link href="/products" className={btnPrimary}>
                Shop Collection
                <Icon name="arrow_forward" size={18} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {arrivals.length > 0 && (
        <section
          id="new-arrivals"
          className="mx-auto max-w-7xl px-gutter-md py-section-sm sm:px-gutter-lg sm:py-section"
        >
          <SectionHead
            title="New Arrivals"
            sub="Freshly landed accessories and conditioning essentials."
            right={
              <span className="rounded-sm border border-outline-variant bg-surface-container px-2.5 py-1 font-label text-label-md uppercase tracking-wider text-on-surface">
                Just In
              </span>
            }
          />
          <ProductGrid products={arrivals} columns={3} describe />
        </section>
      )}

      <section
        id="why-us"
        className="border-t border-outline-variant bg-surface-container/50"
      >
        <div className="mx-auto max-w-7xl px-gutter-md py-section-sm sm:px-gutter-lg sm:py-section">
          <SectionHead
            title="Why Train With Us"
            sub="What to expect when you order from us."
          />
          <div className="grid grid-cols-1 items-stretch gap-gutter-md sm:grid-cols-2 lg:grid-cols-5">
            {WHY.map(([icon, title, text]) => (
              <article
                key={title}
                className="flex flex-col gap-3 rounded-md border border-outline-variant bg-surface-container p-6"
              >
                <Icon name={icon} size={28} className="text-primary" />
                <h3 className="font-title text-title-md text-on-surface">
                  {title}
                </h3>
                <p className="font-body text-body-sm text-on-surface-variant">
                  {text}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
