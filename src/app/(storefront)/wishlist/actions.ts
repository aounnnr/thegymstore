"use server";

import { listProducts } from "@/modules/storefront/queries";

export interface SavedItem {
  slug: string;
  title: string;
  price: number | null;
  image: { url: string; alt: string | null } | null;
}

export async function savedItemsAction(slugs: unknown): Promise<SavedItem[]> {
  if (!Array.isArray(slugs)) return [];
  const clean = slugs
    .filter(
      (s): s is string => typeof s === "string" && /^[a-z0-9-]{1,120}$/.test(s),
    )
    .slice(0, 60);
  if (clean.length === 0) return [];
  try {
    const list = await listProducts({ slugs: clean, limit: 60 });
    return list.map((p) => ({
      slug: p.slug,
      title: p.title,
      price: p.price_from,
      image: p.image,
    }));
  } catch {
    return [];
  }
}
