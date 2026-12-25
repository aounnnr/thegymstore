import { requireAdmin } from "@/lib/admin/auth";
import { ActionForm } from "@/components/action-form";
import { createProductAction } from "../actions";

export const metadata = { title: "Add product" };

export default async function NewProductPage() {
  await requireAdmin();
  return (
    <section className="max-w-xl space-y-4">
      <h1 className="text-2xl font-semibold">Add product</h1>
      <p className="text-sm text-neutral-600">
        Start with the title. You add variants, images and details on the next
        screen. New products are saved as drafts.
      </p>
      <ActionForm
        action={createProductAction}
        submitLabel="Create draft"
        className="space-y-3"
      >
        <input type="hidden" name="description" value="" />
        <input type="hidden" name="tags" value="" />
        <input type="hidden" name="category_id" value="" />
        <label className="flex flex-col gap-1 text-sm">
          Title
          <input
            name="title"
            required
            minLength={3}
            className="rounded border border-neutral-300 px-3 py-2"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Supplier name (private)
          <input
            name="supplier_name"
            defaultValue="HHC"
            className="rounded border border-neutral-300 px-3 py-2"
          />
        </label>
      </ActionForm>
    </section>
  );
}
