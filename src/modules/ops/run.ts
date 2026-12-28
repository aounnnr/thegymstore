import "server-only";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin/auth";
import type { FormState } from "@/components/action-form";
import { audit } from "@/modules/catalog/repository";
import { opsErrorMessage } from "./schemas";

/** Admin check, error handling and cache refresh shared by every admin action. */
export async function run(
  paths: string[],
  fn: () => Promise<FormState>,
): Promise<FormState> {
  await requireAdmin();
  try {
    const r = await fn();
    for (const p of paths) revalidatePath(p);
    revalidatePath("/", "layout");
    return r;
  } catch (e) {
    return { error: opsErrorMessage(e instanceof Error ? e.message : "") };
  }
}
export { audit };
