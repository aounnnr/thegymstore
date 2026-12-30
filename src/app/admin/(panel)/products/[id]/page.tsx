import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin/auth";
import { ActionForm } from "@/components/action-form";
import {
  getProduct,
  listCategories,
  publicImageUrl,
  type VariantRow,
} from "@/modules/catalog/repository";
import {
  formatOptions,
  formatPkr,
  unitMargin,
} from "@/modules/catalog/helpers";
import { AiSuggest } from "./ai-suggest";
import {
  deleteImageAction,
  deleteProductAction,
  deleteVariantAction,
  saveVariantAction,
  updateProductAction,
  uploadImageAction,
} from "../actions";

const input = "rounded border border-neutral-300 px-2 py-1.5 text-sm w-full";
const label = "flex flex-col gap-1 text-xs text-neutral-600";

function VariantFields({ v }: { v?: VariantRow }) {
  return (
    <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
      <label className={`${label} col-span-2`}>
        Options (Size=M, Color=Black)
        <input
          name="options"
          defaultValue={v ? formatOptions(v.options) : ""}
          className={input}
        />
      </label>
      <label className={label}>
        SKU
        <input name="sku" defaultValue={v?.sku ?? ""} className={input} />
      </label>
      <label className={label}>
        Selling price (Rs)
        <input
          name="selling_price"
          required
          defaultValue={v?.selling_price ?? ""}
          className={input}
        />
      </label>
      <label className={label}>
        Compare-at price
        <input
          name="compare_at_price"
          defaultValue={v?.compare_at_price ?? ""}
          className={input}
        />
      </label>
      <label className={label}>
        Supplier cost (private)
        <input
          name="supplier_cost"
          defaultValue={v?.supplier_cost ?? ""}
          className={input}
        />
      </label>
      <label className={label}>
        Weight (grams)
        <input
          name="weight_grams"
          defaultValue={v?.weight_grams ?? ""}
          className={input}
        />
      </label>
      <label className="flex items-center gap-2 pt-5 text-sm">
        <input
          type="checkbox"
          name="is_available"
          defaultChecked={v ? v.is_available : true}
        />{" "}
        In stock
      </label>
    </div>
  );
}

export default async function EditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const [p, categories] = await Promise.all([getProduct(id), listCategories()]);
  if (!p) notFound();

  return (
    <section className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href="/admin/products"
            className="text-sm text-neutral-500 underline"
          >
            ← Products
          </Link>
          <h1 className="text-2xl font-semibold">{p.title}</h1>
        </div>
        {p.status === "published" && (
          <Link
            href={`/products/${p.slug}`}
            target="_blank"
            className="text-sm underline"
          >
            View on store
          </Link>
        )}
      </div>

      <div className="space-y-3">
        <h2 className="text-lg font-semibold">Details</h2>
        <AiSuggest productId={p.id} />
        <ActionForm
          action={updateProductAction}
          submitLabel="Save product"
          className="space-y-3"
        >
          <input type="hidden" name="id" value={p.id} />
          <div className="grid gap-3 md:grid-cols-2">
            <label className={`${label} md:col-span-2`}>
              Title
              <input
                id="title"
                name="title"
                required
                defaultValue={p.title}
                className={input}
              />
            </label>
            <label className={label}>
              Slug (web address)
              <input name="slug" defaultValue={p.slug} className={input} />
            </label>
            <label className={label}>
              Status
              <select name="status" defaultValue={p.status} className={input}>
                <option value="draft">Draft (hidden)</option>
                <option value="published">Published (visible)</option>
                <option value="archived">Archived (hidden)</option>
              </select>
            </label>
            <label className={label}>
              Category
              <select
                name="category_id"
                defaultValue={p.category_id ?? ""}
                className={input}
              >
                <option value="">None</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <label className={label}>
              Tags (comma separated)
              <input
                name="tags"
                defaultValue={p.tags.join(", ")}
                className={input}
              />
            </label>
            <label className={`${label} md:col-span-2`}>
              Key benefits (one per line, up to 6; only true, specific facts)
              <textarea
                name="benefits"
                rows={4}
                defaultValue={(p.benefits ?? []).join("\n")}
                className={input}
              />
            </label>
            <label className={`${label} md:col-span-2`}>
              Description (written by you)
              <textarea
                name="description"
                rows={6}
                defaultValue={p.description}
                className={input}
              />
            </label>
            <label className={label}>
              SEO title (optional)
              <input
                name="seo_title"
                defaultValue={p.seo_title ?? ""}
                className={input}
              />
            </label>
            <label className={label}>
              Meta description
              <textarea
                id="meta_description"
                name="meta_description"
                rows={2}
                defaultValue={p.meta_description ?? ""}
                className={input}
              />
            </label>
          </div>
          <h3 className="pt-2 text-sm font-semibold">
            Private (never shown to customers)
          </h3>
          <div className="grid gap-3 md:grid-cols-2">
            <label className={label}>
              Supplier name
              <input
                name="supplier_name"
                defaultValue={p.supplier_name ?? ""}
                className={input}
              />
            </label>
            <label className={label}>
              Supplier reference
              <input
                name="supplier_reference"
                defaultValue={p.supplier_reference ?? ""}
                className={input}
              />
            </label>
            <label className={`${label} md:col-span-2`}>
              Fulfilment notes
              <textarea
                name="fulfillment_notes"
                rows={2}
                defaultValue={p.fulfillment_notes ?? ""}
                className={input}
              />
            </label>
          </div>
        </ActionForm>
      </div>

      <div className="space-y-3">
        <h2 className="text-lg font-semibold">Variants and prices</h2>
        {p.product_variants.length === 0 && (
          <p className="text-sm text-neutral-500">
            No variants yet. Add one below. A product needs an available variant
            to be published.
          </p>
        )}
        {p.product_variants.map((v) => {
          const m = unitMargin(
            Number(v.selling_price),
            v.supplier_cost === null ? null : Number(v.supplier_cost),
          );
          return (
            <div key={v.id} className="space-y-2 rounded border p-3">
              <ActionForm
                action={saveVariantAction}
                submitLabel="Save variant"
                className="space-y-2"
              >
                <input type="hidden" name="product_id" value={p.id} />
                <input type="hidden" name="variant_id" value={v.id} />
                <VariantFields v={v} />
              </ActionForm>
              <div className="flex items-center justify-between text-xs text-neutral-600">
                <span>
                  {m
                    ? `Margin per unit before shipping: ${formatPkr(m.amount)} (${m.percent}%)`
                    : "Add a supplier cost to see the margin."}
                </span>
                <ActionForm
                  action={deleteVariantAction}
                  submitLabel="Delete variant"
                  danger
                  confirm="Delete this variant?"
                >
                  <input type="hidden" name="product_id" value={p.id} />
                  <input type="hidden" name="variant_id" value={v.id} />
                </ActionForm>
              </div>
            </div>
          );
        })}
        <div className="rounded border border-dashed p-3">
          <h3 className="mb-2 text-sm font-semibold">Add a variant</h3>
          <ActionForm
            action={saveVariantAction}
            submitLabel="Add variant"
            className="space-y-2"
          >
            <input type="hidden" name="product_id" value={p.id} />
            <VariantFields />
          </ActionForm>
        </div>
      </div>

      <div className="space-y-3">
        <h2 className="text-lg font-semibold">Images</h2>
        <div className="flex flex-wrap gap-3">
          {p.product_images.map((img) => (
            <div key={img.id} className="w-36 space-y-1 rounded border p-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={publicImageUrl(img.storage_path)}
                alt={img.alt_text ?? p.title}
                className="h-28 w-full rounded object-cover"
              />
              <ActionForm
                action={deleteImageAction}
                submitLabel="Remove"
                danger
                confirm="Remove this image?"
              >
                <input type="hidden" name="product_id" value={p.id} />
                <input type="hidden" name="image_id" value={img.id} />
              </ActionForm>
            </div>
          ))}
        </div>
        <ActionForm
          action={uploadImageAction}
          submitLabel="Upload image"
          className="flex flex-wrap items-end gap-3"
        >
          <input type="hidden" name="product_id" value={p.id} />
          <label className={label}>
            Image (JPG, PNG or WebP, max 4 MB)
            <input
              type="file"
              name="image"
              accept="image/jpeg,image/png,image/webp"
              required
              className="text-sm"
            />
          </label>
          <label className={label}>
            Alt text (describes the image)
            <input name="alt_text" className={input} />
          </label>
        </ActionForm>
      </div>

      <div className="rounded border border-red-200 p-3">
        <h2 className="mb-2 text-sm font-semibold text-red-700">
          Delete product
        </h2>
        <p className="mb-2 text-xs text-neutral-600">
          This permanently removes the product, its variants and images. To hide
          it instead, set the status to Archived.
        </p>
        <ActionForm
          action={deleteProductAction}
          submitLabel="Delete product"
          danger
          confirm="Delete this product permanently?"
        >
          <input type="hidden" name="id" value={p.id} />
        </ActionForm>
      </div>
    </section>
  );
}
