import "server-only";
import { serviceClient } from "@/lib/supabase/service";
import type { AiConfig, AiLogEntry } from "./service";
import type { ProviderName } from "./providers";

// Defaults only: model names are settings (ai_models) or env values, because vendors retire models.
// Order matters: when one model hits its limit or fails, the next one is tried.
// These names come from the owner's own Groq model list; vendors retire models, so override with GROQ_MODELS.
const DEFAULT_MODELS: Record<ProviderName, string[]> = {
  groq: ["openai/gpt-oss-120b", "openai/gpt-oss-20b", "qwen/qwen3.8-27b"],
  openai: ["gpt-4o-mini"],
};

/** Accepts a string ("a,b") or an array; trims and removes empties and duplicates. */
export function parseModelList(v: unknown): string[] {
  const raw = Array.isArray(v) ? v : typeof v === "string" ? v.split(",") : [];
  return [
    ...new Set(
      raw
        .filter((x): x is string => typeof x === "string")
        .map((x) => x.trim())
        .filter(Boolean),
    ),
  ];
}

const first = (...lists: string[][]) => lists.find((l) => l.length) ?? [];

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
    Record<ProviderName, unknown>
  >;
  return {
    order,
    models: {
      groq: first(
        parseModelList(saved.groq),
        parseModelList(process.env.GROQ_MODELS),
        parseModelList(process.env.GROQ_MODEL),
        DEFAULT_MODELS.groq,
      ),
      openai: first(
        parseModelList(saved.openai),
        parseModelList(process.env.OPENAI_MODELS),
        parseModelList(process.env.OPENAI_MODEL),
        DEFAULT_MODELS.openai,
      ),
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
