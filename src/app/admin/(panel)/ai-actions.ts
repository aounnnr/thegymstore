"use server";

import { requireAdmin } from "@/lib/admin/auth";
import { loadAiConfig, logAiGeneration } from "@/modules/ai/config";
import { AiUnavailable, generate } from "@/modules/ai/service";
import { buildAdminPrompt } from "@/modules/chat/admin-context";
import { cleanMessages } from "@/modules/chat/context";
import type { ChatReply } from "@/modules/chat/types";
import { rateLimit } from "@/modules/orders/customer-repository";
import {
  countByStatus,
  countCatalog,
  dashboardData,
  marginData,
} from "@/modules/orders/admin-repository";
import {
  marginSummary,
  parseRange,
  summarize,
  topProducts,
} from "@/modules/orders/dashboard";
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

export type InsightsReply = { text: string } | { error: string };

/** AI reads aggregate numbers only (no customer data) and writes a short business summary. */
export async function insightsAction(
  rangeInput: string,
): Promise<InsightsReply> {
  await requireAdmin();
  const range = parseRange(rangeInput);
  try {
    if (!(await rateLimit("ai:admin", 3600, 60)))
      return {
        error:
          "AI request limit reached for this hour. Please try again later.",
      };
    const [counts, data, margin, config] = await Promise.all([
      countByStatus(),
      dashboardData(range),
      marginData(range),
      loadAiConfig(),
    ]);
    const s = summarize(data.orders, range, new Date());
    const m = marginSummary(margin);
    const top = topProducts(data.lines, 5)
      .map((p) => `${p.title}: ${p.units} units, PKR ${p.revenue}`)
      .join("; ");
    const fmt = (v: number | null) => (v === null ? "n/a" : `${v.toFixed(1)}%`);
    const facts = `Period: ${range} (${s.days.length} days).
Orders placed: ${s.orders} (change vs previous period: ${fmt(s.ordersChange)}).
Delivered revenue: PKR ${s.revenue} (change: ${fmt(s.revenueChange)}).
Orders by status (all time): ${
      Object.entries(counts)
        .map(([k, v]) => `${k} ${v}`)
        .join(", ") || "none"
    }.
Delivered orders in period: ${m.delivered}; profit: PKR ${m.profit}; losses on refused/returned: PKR ${m.loss}; net: PKR ${m.net}; margin: ${fmt(m.marginPct)}; delivered orders with missing cost data: ${m.incomplete}.
Top products: ${top || "none"}.`;
    const r = await generate(
      "admin_insights",
      {
        system: `You are a business analyst for a small cash-on-delivery gym-gear store in Pakistan that fulfils through a supplier (HHC) by hand. Write plain, practical insights for the owner in English.
Rules: use ONLY the numbers given; never invent figures, causes or customers; if data is thin or missing say so; mention missing cost data if present. Output: 4 to 5 short bullet lines starting with "- ", then a line "Next steps:" followed by 2 short bullet lines. No tables, no markdown headings.`,
        user: facts,
      },
      { config, log: logAiGeneration },
    );
    return { text: r.text.trim() };
  } catch (e) {
    if (e instanceof AiUnavailable) return { error: e.userMessage };
    return { error: GENERIC };
  }
}
