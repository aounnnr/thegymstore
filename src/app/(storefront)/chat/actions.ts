"use server";

import { clientIp } from "@/lib/request-ip";
import { loadAiConfig, logAiGeneration } from "@/modules/ai/config";
import { AiUnavailable } from "@/modules/ai/service";
import { rateLimit } from "@/modules/orders/customer-repository";
import {
  getCategories,
  getSettings,
  listProducts,
} from "@/modules/storefront/queries";
import { cleanMessages } from "@/modules/chat/context";
import { answerChat } from "@/modules/chat/service";

export type { ChatReply } from "@/modules/chat/types";
import type { ChatReply } from "@/modules/chat/types";

const GENERIC = "Something went wrong. Please try again in a few minutes.";

export async function chatAction(messages: unknown): Promise<ChatReply> {
  const clean = cleanMessages(messages);
  if (!clean) return { error: "Please type a message." };
  try {
    // Fails closed: if the counter cannot be read, no AI call is made.
    const ip = await clientIp();
    const [perUser, overall] = await Promise.all([
      rateLimit(`chat:ip:${ip}`, 600, 20),
      rateLimit("chat:all", 3600, 600),
    ]);
    if (!perUser)
      return {
        error: "You are sending messages too fast. Please wait a few minutes.",
      };
    if (!overall) return { error: GENERIC };

    const [settings, categories, products, config] = await Promise.all([
      getSettings(),
      getCategories(),
      listProducts({ limit: 40 }),
      loadAiConfig(),
    ]);
    const reply = await answerChat(
      clean,
      {
        storeName: settings.store_name,
        shippingEnabled: settings.shipping_fee_enabled,
        shippingFee: settings.shipping_fee_amount,
        categories: categories.map((c) => c.name),
        products: products.map((p) => ({
          title: p.title,
          slug: p.slug,
          priceFrom: p.price_from,
          description: p.description,
        })),
      },
      { config, log: logAiGeneration },
    );
    return { reply };
  } catch (e) {
    if (e instanceof AiUnavailable) return { error: e.userMessage };
    return { error: GENERIC };
  }
}
