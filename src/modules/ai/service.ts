import {
  callProvider,
  ProviderError,
  type ProviderName,
  type ProviderResult,
} from "./providers";

export const DEFAULT_RETRY_MINUTES = 5;

export class AiUnavailable extends Error {
  constructor(public retryAfterMinutes: number) {
    super("AI unavailable");
  }
  get userMessage() {
    return `Something went wrong. Please try again in ${this.retryAfterMinutes} minutes.`;
  }
}

export interface AiConfig {
  order: ProviderName[];
  /** Models per provider, tried in order. Each model has its own limit, so the next one takes over. */
  models: Record<ProviderName, string[]>;
  keys: Partial<Record<ProviderName, string>>;
}

export interface AiLogEntry {
  feature: string;
  provider: ProviderName | null;
  model: string | null;
  status: "success" | "failed";
  errorCode?: string;
  inputTokens?: number;
  outputTokens?: number;
  productId?: string;
}

export interface GenerateDeps {
  config: AiConfig;
  log: (entry: AiLogEntry) => Promise<void>;
  call?: typeof callProvider;
  fetchImpl?: typeof fetch;
  /** Rejects text the caller cannot use, so the next provider is tried. */
  validate?: (text: string) => boolean;
}

/** Tries each provider in order. Any failure moves to the next; if all fail, AiUnavailable. */
export async function generate(
  feature: string,
  prompt: {
    system: string;
    user: string;
    history?: { role: "user" | "assistant"; content: string }[];
  },
  deps: GenerateDeps,
  productId?: string,
): Promise<ProviderResult & { provider: ProviderName; model: string }> {
  const call = deps.call ?? callProvider;
  let retry: number | undefined;

  const attempts = deps.config.order.flatMap((provider) =>
    (deps.config.models[provider] ?? []).map((model) => ({ provider, model })),
  );
  const skipProvider = new Set<ProviderName>();
  for (const { provider, model } of attempts) {
    const apiKey = deps.config.keys[provider];
    if (!apiKey || !model || skipProvider.has(provider)) continue; // not configured: skip quietly
    try {
      const result = await call({
        provider,
        model,
        apiKey,
        ...prompt,
        fetchImpl: deps.fetchImpl,
      });
      if (deps.validate && !deps.validate(result.text))
        throw new ProviderError("unusable_output");
      await deps
        .log({
          feature,
          provider,
          model,
          status: "success",
          inputTokens: result.inputTokens,
          outputTokens: result.outputTokens,
          productId,
        })
        .catch(() => {});
      return { ...result, provider, model };
    } catch (e) {
      const code = e instanceof ProviderError ? e.code : "unknown_error";
      // A bad key or empty billing affects every model of that provider, so skip its other models.
      if (code === "auth_failed" || code === "billing")
        skipProvider.add(provider);
      if (e instanceof ProviderError && e.retryAfterMinutes)
        retry = Math.max(retry ?? 0, e.retryAfterMinutes);
      await deps
        .log({
          feature,
          provider,
          model,
          status: "failed",
          errorCode: code,
          productId,
        })
        .catch(() => {});
    }
  }
  throw new AiUnavailable(retry ?? DEFAULT_RETRY_MINUTES);
}
