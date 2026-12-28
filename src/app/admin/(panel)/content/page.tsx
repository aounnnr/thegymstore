import { requireAdmin } from "@/lib/admin/auth";
import { ActionForm } from "@/components/action-form";
import { getAnnouncement, listPages } from "@/modules/ops/repository";
import {
  deletePageAction,
  saveAnnouncementAction,
  savePageAction,
} from "./actions";

export const metadata = { title: "Content Management" };
const input = "rounded border border-neutral-300 px-2 py-1 text-sm";

export default async function ContentPage() {
  await requireAdmin();
  const [pages, announcement] = await Promise.all([
    listPages(),
    getAnnouncement(),
  ]);
  return (
    <section className="space-y-8">
      <h1 className="text-2xl font-semibold">Content Management</h1>

      <ActionForm
        action={saveAnnouncementAction}
        submitLabel="Save announcement"
        className="max-w-xl space-y-2 rounded border p-4"
      >
        <label className="flex flex-col text-xs">
          Announcement bar (top of every page, leave empty to hide)
          <input
            name="text"
            defaultValue={announcement}
            maxLength={160}
            className={input}
          />
        </label>
        <p className="text-xs opacity-70">
          Only state things that are true (for example a real, active offer).
        </p>
      </ActionForm>

      <div className="space-y-3">
        <h2 className="font-semibold">Info pages</h2>
        <p className="text-sm opacity-70">
          Pages such as About, Shipping, Returns or Contact. Published pages are
          linked in the footer at /pages/your-slug. You write the text: nothing
          is pre-filled, so no policy is stated until you decide it.
        </p>
        <ActionForm
          action={savePageAction}
          submitLabel="Add page"
          className="space-y-2 rounded border p-4"
        >
          <PageFields />
        </ActionForm>
        {pages.map((p) => (
          <div key={p.id} className="space-y-2 rounded border p-4">
            <ActionForm
              action={savePageAction}
              submitLabel="Save"
              className="space-y-2"
            >
              <input type="hidden" name="id" value={p.id} />
              <PageFields page={p} />
            </ActionForm>
            <ActionForm
              action={deletePageAction}
              submitLabel="Delete"
              danger
              confirm="Delete this page?"
            >
              <input type="hidden" name="id" value={p.id} />
            </ActionForm>
          </div>
        ))}
      </div>
    </section>
  );
}

function PageFields({
  page,
}: {
  page?: {
    title: string;
    slug: string;
    body: string;
    is_published: boolean;
    sort_order: number;
  };
}) {
  return (
    <>
      <div className="flex flex-wrap gap-3">
        <label className="flex flex-col text-xs">
          Title
          <input
            name="title"
            defaultValue={page?.title}
            required
            className={input}
          />
        </label>
        <label className="flex flex-col text-xs">
          Slug (web address)
          <input
            name="slug"
            defaultValue={page?.slug}
            required
            className={input}
          />
        </label>
        <label className="flex flex-col text-xs">
          Order
          <input
            name="sort_order"
            type="number"
            min={0}
            defaultValue={page?.sort_order ?? 0}
            className={`${input} w-20`}
          />
        </label>
        <label className="flex items-center gap-1 text-xs">
          <input
            type="checkbox"
            name="is_published"
            defaultChecked={page?.is_published}
          />
          Published
        </label>
      </div>
      <label className="flex flex-col text-xs">
        Text (blank line = new paragraph)
        <textarea
          name="body"
          rows={6}
          defaultValue={page?.body}
          className={input}
        />
      </label>
    </>
  );
}
