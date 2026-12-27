import { describe, it, expect, vi } from "vitest";
import { callProvider } from "./providers";
import {
  generate,
  AiUnavailable,
  type AiConfig,
  type AiLogEntry,
} from "./service";
import { suggestProductText } from "./product-text";

const config: AiConfig = {
  order: ["groq", "openai"],
  models: { groq: ["m-groq"], openai: ["m-openai"] },
  keys: { groq: "k1", openai: "k2" },
};
const good = JSON.stringify({
  titles: ["Gym Shirt", "Pro Gym Shirt", "Dry-Fit Gym Shirt"],
  meta_description:
    "Breathable gym shirt for training. Order online with cash on delivery across Pakistan.",
});
const reply = (
  body: unknown,
  status = 200,
  headers: Record<string, string> = {},
) => new Response(JSON.stringify(body), { status, headers });
const ok = (text: string) =>
  reply({
    choices: [{ message: { content: text } }],
    usage: { prompt_tokens: 10, completion_tokens: 20 },
  });

function setup(handlers: Record<string, () => Response | Promise<Response>>) {
  const logs: AiLogEntry[] = [];
  const fetchImpl = vi.fn(async (url: string | URL | Request) => {
    const u = String(url);
    const key = u.includes("groq") ? "groq" : "openai";
    return handlers[key]();
  }) as unknown as typeof fetch;
  return {
    logs,
    deps: {
      config,
      fetchImpl,
      log: async (e: AiLogEntry) => {
        logs.push(e);
      },
    },
    fetchImpl,
  };
}

describe("failover", () => {
  it("uses Groq first and logs success", async () => {
    const { deps, logs } = setup({
      groq: () => ok(good),
      openai: () => {
        throw new Error("should not be called");
      },
    });
    const r = await suggestProductText({ title: "Gym shirt" }, deps);
    expect(r.provider).toBe("groq");
    expect(r.titles).toHaveLength(3);
    expect(logs.map((l) => [l.provider, l.status])).toEqual([
      ["groq", "success"],
    ]);
  });
  it("falls back to OpenAI on a rate limit", async () => {
    const { deps, logs } = setup({
      groq: () => reply({}, 429, { "retry-after": "120" }),
      openai: () => ok(good),
    });
    const r = await suggestProductText({ title: "Gym shirt" }, deps);
    expect(r.provider).toBe("openai");
    expect(logs.map((l) => [l.provider, l.status, l.errorCode])).toEqual([
      ["groq", "failed", "rate_limited"],
      ["openai", "success", undefined],
    ]);
  });
  it("falls back on billing, auth, server errors, timeouts and bad output", async () => {
    for (const bad of [
      () => reply({}, 402),
      () => reply({}, 401),
      () => reply({}, 500),
      () => {
        throw new Error("net");
      },
      () => ok("not json"),
      () => ok('{"titles":[]}'),
    ]) {
      const { deps } = setup({ groq: bad, openai: () => ok(good) });
      expect(
        (await suggestProductText({ title: "x y z" }, deps)).provider,
      ).toBe("openai");
    }
  });
  it("throws AiUnavailable with the retry hint when every provider fails", async () => {
    const { deps } = setup({
      groq: () => reply({}, 429, { "retry-after": "600" }),
      openai: () => reply({}, 500),
    });
    const err = await suggestProductText({ title: "x y z" }, deps).catch(
      (e) => e,
    );
    expect(err).toBeInstanceOf(AiUnavailable);
    expect(err.retryAfterMinutes).toBe(10);
    expect(err.userMessage).toBe(
      "Something went wrong. Please try again in 10 minutes.",
    );
  });
  it("uses a 5 minute default when no provider gives a hint", async () => {
    const { deps } = setup({
      groq: () => reply({}, 500),
      openai: () => reply({}, 500),
    });
    const err = await generate("t", { system: "s", user: "u" }, deps).catch(
      (e) => e,
    );
    expect(err.retryAfterMinutes).toBe(5);
  });
  it("skips providers without a key or model, and fails cleanly when none is configured", async () => {
    const { deps } = setup({
      groq: () => {
        throw new Error("no");
      },
      openai: () => ok(good),
    });
    const r = await suggestProductText(
      { title: "x y z" },
      { ...deps, config: { ...config, keys: { openai: "k2" } } },
    );
    expect(r.provider).toBe("openai");
    const err = await generate(
      "t",
      { system: "s", user: "u" },
      { ...deps, config: { ...config, keys: {} } },
    ).catch((e) => e);
    expect(err).toBeInstanceOf(AiUnavailable);
  });
  it("a failing log never breaks generation", async () => {
    const { deps } = setup({ groq: () => ok(good), openai: () => ok(good) });
    const r = await suggestProductText(
      { title: "x y z" },
      {
        ...deps,
        log: async () => {
          throw new Error("db down");
        },
      },
    );
    expect(r.provider).toBe("groq");
  });
});

describe("what is sent and stored", () => {
  it("sends product data only and never writes prompt text to the log", async () => {
    const { deps, logs, fetchImpl } = setup({
      groq: () => ok(good),
      openai: () => ok(good),
    });
    await suggestProductText(
      { title: "Gym shirt", category: "Gym wear", tags: ["cotton"] },
      deps,
    );
    const body = JSON.parse(
      (
        (fetchImpl as unknown as ReturnType<typeof vi.fn>).mock
          .calls[0][1] as RequestInit
      ).body as string,
    );
    expect(body.messages[1].content).toContain("Gym shirt");
    expect(body.model).toBe("m-groq");
    expect(JSON.stringify(logs)).not.toContain("Gym shirt");
  });
  it("trims meta descriptions to 160 characters", async () => {
    const long = JSON.stringify({
      titles: ["Gym Shirt"],
      meta_description: "a".repeat(190),
    });
    const { deps } = setup({ groq: () => ok(long), openai: () => ok(good) });
    expect(
      (await suggestProductText({ title: "x y z" }, deps)).meta_description,
    ).toHaveLength(160);
  });
});

describe("provider request", () => {
  it("sends the key as a bearer token to the right address", async () => {
    const f = vi.fn(async () => ok("hi")) as unknown as typeof fetch;
    await callProvider({
      provider: "groq",
      model: "m",
      apiKey: "secret",
      system: "s",
      user: "u",
      fetchImpl: f,
    });
    const [url, init] = (f as unknown as ReturnType<typeof vi.fn>).mock
      .calls[0] as [string, RequestInit];
    expect(url).toBe("https://api.groq.com/openai/v1/chat/completions");
    expect((init.headers as Record<string, string>).authorization).toBe(
      "Bearer secret",
    );
  });
});

describe("multiple models per provider", () => {
  const multi: AiConfig = {
    order: ["groq", "openai"],
    models: { groq: ["g1", "g2", "g3"], openai: ["o1"] },
    keys: { groq: "k1", openai: "k2" },
  };
  const deps = (call: (c: { provider: string; model: string }) => unknown) => ({
    config: multi,
    log: async () => {},
    call: (async (c: { provider: string; model: string }) => call(c)) as never,
  });

  it("moves to the next model when one fails, then to the next provider", async () => {
    const seen: string[] = [];
    const r = await generate(
      "t",
      { system: "s", user: "u" },
      deps((c) => {
        seen.push(c.model);
        if (c.model !== "o1") throw new Error("limit");
        return { text: "ok" };
      }),
    );
    expect(seen).toEqual(["g1", "g2", "g3", "o1"]);
    expect(r.model).toBe("o1");
  });

  it("uses the second model when the first is rate limited", async () => {
    const { ProviderError } = await import("./providers");
    const r = await generate(
      "t",
      { system: "s", user: "u" },
      deps((c) => {
        if (c.model === "g1") throw new ProviderError("rate_limited", 2);
        return { text: "ok" };
      }),
    );
    expect(r.model).toBe("g2");
  });

  it("skips the other models of a provider whose key is rejected", async () => {
    const { ProviderError } = await import("./providers");
    const seen: string[] = [];
    await generate(
      "t",
      { system: "s", user: "u" },
      deps((c) => {
        seen.push(c.model);
        if (c.provider === "groq") throw new ProviderError("auth_failed");
        return { text: "ok" };
      }),
    );
    expect(seen).toEqual(["g1", "o1"]);
  });
});
