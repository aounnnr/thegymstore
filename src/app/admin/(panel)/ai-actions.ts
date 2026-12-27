"use server";

import { requireAdmin } from "@/lib/admin/auth";
import { loadAiConfig, logAiGeneration } from "@/modules/ai/config";
import { AiUnavailable, generate } from "@/modules/ai/service";
import { buildAdminPrompt } from "@/modules/chat/admin-context";
import { cleanMessages } from "@/modules/chat/context";
import type { ChatReply } from "@/modules/chat/types";
import { rateLimit } from "@/modules/orders/customer-repository";
import { countByStatus, countCatalog } from "@/modules/orders/admin-repository";
import { getSettings, listProducts } from "@/modules/storefront/queries";

const GENERIC = "Something went wrong. Please try again in a few minutes.";

export async function adminChatAction(messages: unknown): Promise<ChatReply> {
  await requireAdmin();
  const clean = cleanMessages(messages);
  if (!clean) return { error: "Please type a message." };
  try {
    // Same hourly budget as the product text suggestions. Fails closed.
    if (!(await rateLimit("ai:admin", 3600, 60)))
      return {
        error:
          "AI request limit reached for this hour. Please try again later.",
      };
    const [settings, counts, catalog, products, config] = await Promise.all([
      getSettings(),
      countByStatus(),
      countCatalog(),
      listProducts({ limit: 40 }),
      loadAiConfig(),
    ]);
    const r = await generate(
      "admin_chat",
      {
        system: buildAdminPrompt({
          storeName: settings.store_name,
          shippingEnabled: settings.shipping_fee_enabled,
          shippingFee: settings.shipping_fee_amount,
          orderCounts: counts,
          productCount: catalog.products,
          categoryCount: catalog.categories,
          products: products.map((p) => ({
            title: p.title,
            slug: p.slug,
            priceFrom: p.price_from,
            description: "",
          })),
        }),
        user: clean[clean.length - 1].content,
        history: clean.slice(0, -1),
      },
      { config, log: logAiGeneration },
    );
    return { reply: r.text.trim() };
  } catch (e) {
    if (e instanceof AiUnavailable) return { error: e.userMessage };
    return { error: GENERIC };
  }
}
