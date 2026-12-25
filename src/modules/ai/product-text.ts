import { z } from "zod";
import { generate, type GenerateDeps } from "./service";

export interface ProductTextInput {
  title: string;
  category?: string;
  tags?: string[];
  description?: string;
  productId?: string;
}

const outputSchema = z.object({
  titles: z.array(z.string().min(3).max(120)).min(1).max(5),
  meta_description: z.string().min(20).max(200),
});
export type ProductTextSuggestion = z.infer<typeof outputSchema>;

export const SYSTEM_PROMPT =
  "You write short, honest e-commerce copy for a Pakistani online store selling gym and fitness products. " +
  'Reply with JSON only, no markdown: {"titles": [3 alternative product titles, each under 70 characters], ' +
  '"meta_description": "one search-result description, 120 to 155 characters"}. ' +
  "Use only facts given. Do not invent features, materials, certifications, discounts or guarantees. English only.";

function parse(text: string): ProductTextSuggestion | null {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  try {
    const r = outputSchema.safeParse(JSON.parse(text.slice(start, end + 1)));
    if (!r.success) return null;
    return {
      ...r.data,
      meta_description: r.data.meta_description.slice(0, 160),
    };
  } catch {
    return null;
  }
}

/** Product data only goes to the provider: no customer or order data, ever. */
export async function suggestProductText(
  input: ProductTextInput,
  deps: Omit<GenerateDeps, "validate">,
): Promise<ProductTextSuggestion & { provider: string; model: string }> {
  const user = [
    `Current title: ${input.title}`,
    input.category ? `Category: ${input.category}` : null,
    input.tags?.length ? `Tags: ${input.tags.join(", ")}` : null,
    input.description
      ? `Description written by the owner: ${input.description.slice(0, 1500)}`
      : null,
  ]
    .filter(Boolean)
    .join("\n");

  const r = await generate(
    "product_text",
    { system: SYSTEM_PROMPT, user },
    { ...deps, validate: (t) => parse(t) !== null },
    input.productId,
  );
  return {
    ...(parse(r.text) as ProductTextSuggestion),
    provider: r.provider,
    model: r.model,
  };
}
