"use server";
import type { FormState } from "@/components/action-form";
import { audit, run } from "@/modules/ops/run";
import { firstIssue, pageSchema } from "@/modules/ops/schemas";
import {
  deletePage,
  savePage,
  saveAnnouncement,
} from "@/modules/ops/repository";

export async function savePageAction(
  _p: FormState,
  fd: FormData,
): Promise<FormState> {
  return run(["/admin/content"], async () => {
    const parsed = pageSchema.safeParse(Object.fromEntries(fd));
    if (!parsed.success) return { error: firstIssue(parsed.error) };
    const id = String(fd.get("id") ?? "") || null;
    await savePage(id, parsed.data, fd.get("is_published") === "on");
    await audit(id ? "page.update" : "page.create", "page", id, {
      slug: parsed.data.slug,
    });
    return { ok: "Saved." };
  });
}
export async function deletePageAction(
  _p: FormState,
  fd: FormData,
): Promise<FormState> {
  return run(["/admin/content"], async () => {
    const id = String(fd.get("id"));
    await deletePage(id);
    await audit("page.delete", "page", id);
    return { ok: "Deleted." };
  });
}
export async function saveAnnouncementAction(
  _p: FormState,
  fd: FormData,
): Promise<FormState> {
  return run(["/admin/content"], async () => {
    const text = String(fd.get("text") ?? "")
      .trim()
      .slice(0, 160);
    await saveAnnouncement(text);
    await audit("announcement.update", "settings", null);
    return { ok: "Saved." };
  });
}
