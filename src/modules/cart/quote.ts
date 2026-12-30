import "server-only";
import { publicClient } from "@/lib/supabase/public";
import { publicImageUrl } from "@/modules/catalog/public-urls";
import { deliveryWindow } from "./delivery";
import { getSettings } from "@/modules/storefront/queries";
import {
  parseCart,
  priceQuote,
  type CartLine,
  type Quote,
  type QuotedLine,
} from "./cart";

/** Reads current prices and availability from the public views, for display only. */
export async function quoteCart(rawLines: unknown): Promise<Quote> {
  const q = await quoteCartInner(rawLines);
  const s = await getSettings();
  return {
    ...q,
    delivery: deliveryWindow(
      new Date(),
      s.deliveryDays.min,
      s.deliveryDays.max,
    ),
  };
}

async function quoteCartInner(rawLines: unknown): Promise<Quote> {
  const lines: CartLine[] = parseCart(JSON.stringify(rawLines));
  const settings = await getSettings();
  if (!lines.length)
    return priceQuote(
      [],
      settings.shipping_fee_enabled,
      settings.shipping_fee_amount,
      settings.offers,
    );

  const c = publicClient();
  const { data: vs } = await c
    .from("storefront_variants")
    .select("id,product_id,options,selling_price,is_available")
    .in(
      "id",
      lines.map((l) => l.variantId),
    );
  const variants = (vs ?? []) as {
    id: string;
    product_id: string;
    options: Record<string, string>;
    selling_price: number | string;
    is_available: boolean;
  }[];
  const productIds = [...new Set(variants.map((v) => v.product_id))];
  const [{ data: ps }, { data: imgs }] = productIds.length
    ? await Promise.all([
        c
          .from("storefront_products")
          .select("id,title,slug")
          .in("id", productIds),
        c
          .from("storefront_images")
          .select("product_id,storage_path,alt_text,sort_order")
          .in("product_id", productIds)
          .order("sort_order"),
      ])
    : [{ data: [] }, { data: [] }];
  const products = new Map(
    ((ps ?? []) as { id: string; title: string; slug: string }[]).map((p) => [
      p.id,
      p,
    ]),
  );
  const firstImage = new Map<string, { url: string; alt: string | null }>();
  for (const i of (imgs ?? []) as {
    product_id: string;
    storage_path: string;
    alt_text: string | null;
  }[]) {
    if (!firstImage.has(i.product_id))
      firstImage.set(i.product_id, {
        url: publicImageUrl(i.storage_path),
        alt: i.alt_text,
      });
  }

  const quoted: QuotedLine[] = lines.map((l) => {
    const v = variants.find((x) => x.id === l.variantId);
    const p = v ? products.get(v.product_id) : undefined;
    return {
      variantId: l.variantId,
      productId: v?.product_id ?? "",
      slug: p?.slug ?? "",
      title: p?.title ?? "Item no longer available",
      variantLabel: v
        ? Object.entries(v.options)
            .map(([k, val]) => `${k}: ${val}`)
            .join(", ")
        : "",
      unitPrice: v ? Number(v.selling_price) : 0,
      quantity: l.quantity,
      available: Boolean(v && p && v.is_available),
      image: v ? (firstImage.get(v.product_id) ?? null) : null,
    };
  });
  return priceQuote(
    quoted,
    settings.shipping_fee_enabled,
    settings.shipping_fee_amount,
    settings.offers,
  );
}
