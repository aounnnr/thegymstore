import type { MetadataRoute } from "next";
import {
  getCategories,
  getPages,
  listAllSlugs,
} from "@/modules/storefront/queries";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = (process.env.SITE_URL ?? "http://localhost:3000").replace(
    /\/$/,
    "",
  );
  const [products, categories, pages] = await Promise.all([
    listAllSlugs().catch(() => []),
    getCategories().catch(() => []),
    getPages().catch(() => []),
  ]);
  return [
    { url: base, changeFrequency: "daily", priority: 1 },
    { url: `${base}/products`, changeFrequency: "daily", priority: 0.8 },
    ...["contact", "privacy", "terms", "refund-policy", "cookies"].map((s) => ({
      url: `${base}/${s}`,
      changeFrequency: "yearly" as const,
      priority: 0.3,
    })),
    ...pages.map((pg) => ({
      url: `${base}/pages/${pg.slug}`,
      changeFrequency: "monthly" as const,
      priority: 0.3,
    })),
    ...categories.map((c) => ({
      url: `${base}/products?category=${c.slug}`,
      changeFrequency: "weekly" as const,
      priority: 0.5,
    })),
    ...products.map((p) => ({
      url: `${base}/products/${p.slug}`,
      lastModified: p.published_at,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
  ];
}
