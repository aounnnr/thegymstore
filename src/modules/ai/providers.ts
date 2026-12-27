// Both providers speak the OpenAI-style chat completions format.
export type ProviderName = "groq" | "openai";

export interface ProviderCall {
  provider: ProviderName;
  model: string;
  apiKey: string;
  system: string;
  user: string;
  /** Earlier turns of a conversation, oldest first (chat features only). */
  history?: { role: "user" | "assistant"; content: string }[];
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}

export interface ProviderResult {
  text: string;
  inputTokens?: number;
  outputTokens?: number;
}

export class ProviderError extends Error {
  constructor(
    public code: string,
    public retryAfterMinutes?: number,
  ) {
    super(code);
  }
}

const ENDPOINTS: Record<ProviderName, string> = {
  groq: "https://api.groq.com/openai/v1/chat/completions",
  openai: "https://api.openai.com/v1/chat/completions",
};

export async function callProvider(c: ProviderCall): Promise<ProviderResult> {
  const doFetch = c.fetchImpl ?? fetch;
  let res: Response;
  try {
    res = await doFetch(ENDPOINTS[c.provider], {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${c.apiKey}`,
      },
      body: JSON.stringify({
        model: c.model,
        temperature: 0.4,
        messages: [
          { role: "system", content: c.system },
          ...(c.history ?? []),
          { role: "user", content: c.user },
        ],
      }),
      signal: AbortSignal.timeout(c.timeoutMs ?? 20000),
    });
  } catch {
    throw new ProviderError("network_or_timeout");
  }

  if (!res.ok) {
    const retryHeader = Number(res.headers.get("retry-after"));
    const retryMin =
      Number.isFinite(retryHeader) && retryHeader > 0
        ? Math.ceil(retryHeader / 60)
        : undefined;
    if (res.status === 429) throw new ProviderError("rate_limited", retryMin);
    if (res.status === 401 || res.status === 403)
      throw new ProviderError("auth_failed");
    if (res.status === 402) throw new ProviderError("billing");
    throw new ProviderError(`http_${res.status}`, retryMin);
  }

  const data = (await res.json().catch(() => null)) as {
    choices?: { message?: { content?: string } }[];
    usage?: { prompt_tokens?: number; completion_tokens?: number };
  } | null;
  const text = data?.choices?.[0]?.message?.content;
  if (!text) throw new ProviderError("empty_response");
  return {
    text,
    inputTokens: data?.usage?.prompt_tokens,
    outputTokens: data?.usage?.completion_tokens,
  };
}
