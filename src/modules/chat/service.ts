import { generate, type GenerateDeps } from "@/modules/ai/service";
import {
  buildSystemPrompt,
  type CatalogFacts,
  type ChatMessage,
} from "./context";

/** `messages` must already be cleaned by cleanMessages(). */
export async function answerChat(
  messages: ChatMessage[],
  facts: CatalogFacts,
  deps: GenerateDeps,
): Promise<string> {
  const last = messages[messages.length - 1];
  const r = await generate(
    "customer_chat",
    {
      system: buildSystemPrompt(facts),
      user: last.content,
      history: messages.slice(0, -1),
    },
    deps,
  );
  return r.text.trim();
}
