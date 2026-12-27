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
  models: Record<ProviderName, string>;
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

  for (const provider of deps.config.order) {
    const apiKey = deps.config.keys[provider];
    const model = deps.config.models[provider];
    if (!apiKey || !model) continue; // not configured: skip quietly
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
