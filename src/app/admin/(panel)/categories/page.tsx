import { requireAdmin } from "@/lib/admin/auth";
import { ActionForm } from "@/components/action-form";
import { listCategories } from "@/modules/catalog/repository";
import { publicImageUrl } from "@/modules/catalog/public-urls";
import {
  deleteCategoryAction,
  removeCategoryImageAction,
  saveCategoryAction,
  uploadCategoryImageAction,
} from "./actions";

export const metadata = { title: "Categories" };
const input = "rounded border border-neutral-300 px-2 py-1 text-sm";

export default async function CategoriesPage() {
  await requireAdmin();
  const categories = await listCategories();
  return (
    <section className="space-y-6">
      <h1 className="text-2xl font-semibold">Categories</h1>

      <ActionForm
        action={saveCategoryAction}
        submitLabel="Add category"
        className="flex flex-wrap items-end gap-3 rounded border p-4"
      >
        <label className="flex flex-col text-xs">
          Name
          <input name="name" required className={input} />
        </label>
        <label className="flex flex-col text-xs">
          Slug (optional)
          <input name="slug" className={input} />
        </label>
        <label className="flex flex-col text-xs">
          Order
          <input
            name="sort_order"
            type="number"
            defaultValue={0}
            className={`${input} w-20`}
          />
        </label>
        <label className="flex items-center gap-1 text-xs">
          <input type="checkbox" name="is_active" defaultChecked /> Visible
        </label>
      </ActionForm>

      <ul className="space-y-3">
        {categories.length === 0 && (
          <li className="text-sm text-neutral-500">No categories yet.</li>
        )}
        {categories.map((c) => (
          <li
            key={c.id}
            className="flex flex-wrap items-end gap-3 rounded border p-3"
          >
            <ActionForm
              action={saveCategoryAction}
              submitLabel="Save"
              className="flex flex-wrap items-end gap-3"
            >
              <input type="hidden" name="id" value={c.id} />
              <label className="flex flex-col text-xs">
                Name
                <input
                  name="name"
                  defaultValue={c.name}
                  required
                  className={input}
                />
              </label>
              <label className="flex flex-col text-xs">
                Slug
                <input name="slug" defaultValue={c.slug} className={input} />
              </label>
              <label className="flex flex-col text-xs">
                Order
                <input
                  name="sort_order"
                  type="number"
                  defaultValue={c.sort_order}
                  className={`${input} w-20`}
                />
              </label>
              <label className="flex items-center gap-1 text-xs">
                <input
                  type="checkbox"
                  name="is_active"
                  defaultChecked={c.is_active}
                />{" "}
                Visible
              </label>
            </ActionForm>
            <div className="flex items-end gap-3">
              {c.image_path ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={publicImageUrl(c.image_path)}
                  alt={c.name}
                  className="h-14 w-14 rounded-lg object-cover"
                />
              ) : (
                <span className="flex h-14 w-14 items-center justify-center rounded-lg bg-neutral-100 text-[10px] text-neutral-500">
                  No photo
                </span>
              )}
              <ActionForm
                action={uploadCategoryImageAction}
                submitLabel={c.image_path ? "Replace photo" : "Upload photo"}
                className="flex items-end gap-2"
              >
                <input type="hidden" name="id" value={c.id} />
                <label className="flex flex-col text-xs">
                  Photo (JPG, PNG or WebP, max 4 MB)
                  <input
                    type="file"
                    name="image"
                    accept="image/jpeg,image/png,image/webp"
                    required
                    className="text-xs"
                  />
                </label>
              </ActionForm>
              {c.image_path && (
                <ActionForm
                  action={removeCategoryImageAction}
                  submitLabel="Remove photo"
                  danger
                >
                  <input type="hidden" name="id" value={c.id} />
                </ActionForm>
              )}
            </div>
            <ActionForm
              action={deleteCategoryAction}
              submitLabel="Delete"
              danger
              confirm="Delete this category? Products keep existing but lose their category."
            >
              <input type="hidden" name="id" value={c.id} />
            </ActionForm>
          </li>
        ))}
      </ul>
    </section>
  );
}
