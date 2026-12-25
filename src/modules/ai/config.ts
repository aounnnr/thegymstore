import "server-only";
import { serviceClient } from "@/lib/supabase/service";
import type { AiConfig, AiLogEntry } from "./service";
import type { ProviderName } from "./providers";

// Defaults only: model names are settings (ai_models) or env values, because vendors retire models.
const DEFAULT_MODELS: Record<ProviderName, string> = {
  groq: "llama-3.3-70b-versatile",
  openai: "gpt-4o-mini",
};

export async function loadAiConfig(): Promise<AiConfig> {
  const { data } = await serviceClient()
    .from("settings")
    .select("key,value")
    .in("key", ["ai_provider_order", "ai_models"]);
  const rows = new Map(
    (data ?? []).map((r: { key: string; value: unknown }) => [r.key, r.value]),
  );
  const rawOrder = rows.get("ai_provider_order");
  const order = (
    Array.isArray(rawOrder) ? rawOrder : ["groq", "openai"]
  ).filter((p): p is ProviderName => p === "groq" || p === "openai");
  const saved = (rows.get("ai_models") ?? {}) as Partial<
    Record<ProviderName, string>
  >;
  return {
    order,
    models: {
      groq: saved.groq || process.env.GROQ_MODEL || DEFAULT_MODELS.groq,
      openai: saved.openai || process.env.OPENAI_MODEL || DEFAULT_MODELS.openai,
    },
    keys: {
      groq: process.env.GROQ_API_KEY || undefined,
      openai: process.env.OPENAI_API_KEY || undefined,
    },
  };
}

export async function logAiGeneration(e: AiLogEntry) {
  await serviceClient()
    .from("ai_generations")
    .insert({
      feature: e.feature,
      provider: e.provider,
      model: e.model,
      status: e.status,
      error_code: e.errorCode ?? null,
      input_tokens: e.inputTokens ?? null,
      output_tokens: e.outputTokens ?? null,
      product_id: e.productId ?? null,
    });
}
