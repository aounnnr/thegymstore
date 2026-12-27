import { describe, expect, it } from "vitest";
import { buildSystemPrompt, cleanMessages, type CatalogFacts } from "./context";
import { answerChat } from "./service";

const facts: CatalogFacts = {
  storeName: "TheGYMStore",
  shippingEnabled: true,
  shippingFee: 250,
  categories: ["Dumbbells"],
  products: [
    {
      title: "Hex Dumbbell",
      slug: "hex-dumbbell",
      priceFrom: 1500,
      description: "Rubber coated",
    },
    { title: "Yoga Mat", slug: "yoga-mat", priceFrom: null, description: "" },
  ],
};

describe("cleanMessages", () => {
  it("accepts a normal conversation and trims", () => {
    expect(
      cleanMessages([
        { role: "user", content: " hi " },
        { role: "assistant", content: "hello" },
        { role: "user", content: "price?" },
      ]),
    ).toHaveLength(3);
  });
  it("rejects bad shapes, empty and assistant-last", () => {
    expect(cleanMessages("x")).toBeNull();
    expect(cleanMessages([{ role: "system", content: "x" }])).toBeNull();
    expect(cleanMessages([{ role: "user", content: "  " }])).toBeNull();
    expect(
      cleanMessages([
        { role: "user", content: "a" },
        { role: "assistant", content: "b" },
      ]),
    ).toBeNull();
  });
  it("bounds length and history, starts with a user turn", () => {
    const many = Array.from({ length: 30 }, (_, i) => ({
      role: i % 2 ? "assistant" : "user",
      content: "x".repeat(900),
    }));
    many.push({ role: "user", content: "last" });
    const r = cleanMessages(many)!;
    expect(r.length).toBeLessThanOrEqual(8);
    expect(r[0].role).toBe("user");
    expect(r.every((m) => m.content.length <= 500)).toBe(true);
  });
});

describe("buildSystemPrompt", () => {
  it("includes public facts and safety rules only", () => {
    const p = buildSystemPrompt(facts);
    expect(p).toContain("Hex Dumbbell");
    expect(p).toContain("/products/hex-dumbbell");
    expect(p).toContain("out of stock");
    expect(p).toContain("cash on delivery");
    expect(p).toMatch(/cannot place orders/);
    expect(buildSystemPrompt({ ...facts, shippingEnabled: false })).toContain(
      "Free shipping",
    );
  });
});

describe("answerChat", () => {
  it("sends history separately and falls back to the second provider", async () => {
    const calls: string[] = [];
    const text = await answerChat(
      [
        { role: "user", content: "hi" },
        { role: "assistant", content: "hello" },
        { role: "user", content: "price of dumbbell?" },
      ],
      facts,
      {
        config: {
          order: ["groq", "openai"],
          models: { groq: ["g"], openai: ["o"] },
          keys: { groq: "a", openai: "b" },
        },
        log: async () => {},
        call: async (c) => {
          calls.push(c.provider);
          expect(c.user).toBe("price of dumbbell?");
          expect(c.history).toHaveLength(2);
          if (c.provider === "groq") throw new Error("down");
          return { text: " From PKR 1,500 " };
        },
      },
    );
    expect(calls).toEqual(["groq", "openai"]);
    expect(text).toBe("From PKR 1,500");
  });
});
