import { requireAdmin } from "@/lib/admin/auth";
import { ActionForm } from "@/components/action-form";
import { listProductSupplier, listSuppliers } from "@/modules/ops/repository";
import {
  assignSupplierAction,
  deleteSupplierAction,
  saveSupplierAction,
} from "./actions";

export const metadata = { title: "Suppliers" };
const input = "rounded border border-neutral-300 px-2 py-1 text-sm";

export default async function SuppliersPage() {
  await requireAdmin();
  const [suppliers, products] = await Promise.all([
    listSuppliers(),
    listProductSupplier(),
  ]);
  const name = new Map(suppliers.map((s) => [s.id, s.name]));
  return (
    <section className="space-y-6">
      <h1 className="text-2xl font-semibold">Suppliers</h1>
      <p className="text-sm opacity-70">
        Who you buy from (for example HHC). Supplier names stay private and
        never appear on the public store.
      </p>

      <ActionForm
        action={saveSupplierAction}
        submitLabel="Add supplier"
        className="flex flex-wrap items-end gap-3 rounded border p-4"
      >
        <label className="flex flex-col text-xs">
          Name
          <input name="name" required className={input} />
        </label>
        <label className="flex flex-col text-xs">
          Phone
          <input name="phone" className={input} />
        </label>
        <label className="flex flex-col text-xs">
          Notes
          <input name="notes" className={input} />
        </label>
      </ActionForm>

      <div className="space-y-3">
        {suppliers.map((s) => (
          <div key={s.id} className="space-y-2 rounded border p-4">
            <ActionForm
              action={saveSupplierAction}
              submitLabel="Save"
              className="flex flex-wrap items-end gap-3"
            >
              <input type="hidden" name="id" value={s.id} />
              <label className="flex flex-col text-xs">
                Name
                <input
                  name="name"
                  defaultValue={s.name}
                  required
                  className={input}
                />
              </label>
              <label className="flex flex-col text-xs">
                Phone
                <input
                  name="phone"
                  defaultValue={s.phone ?? ""}
                  className={input}
                />
              </label>
              <label className="flex flex-col text-xs">
                Notes
                <input
                  name="notes"
                  defaultValue={s.notes ?? ""}
                  className={input}
                />
              </label>
              <label className="flex items-center gap-1 text-xs">
                <input
                  type="checkbox"
                  name="is_active"
                  defaultChecked={s.is_active}
                />
                Active
              </label>
              <span className="text-xs opacity-70">
                {s.products} product(s)
              </span>
            </ActionForm>
            <ActionForm
              action={deleteSupplierAction}
              submitLabel="Delete"
              danger
              confirm="Delete this supplier? Products stay, but lose the link."
            >
              <input type="hidden" name="id" value={s.id} />
            </ActionForm>
          </div>
        ))}
        {suppliers.length === 0 && <p className="text-sm">No suppliers yet.</p>}
      </div>

      {suppliers.length > 0 && (
        <div className="space-y-2">
          <h2 className="font-semibold">Assign a product to a supplier</h2>
          <ActionForm
            action={assignSupplierAction}
            submitLabel="Assign"
            className="flex flex-wrap items-end gap-3 rounded border p-4"
          >
            <label className="flex flex-col text-xs">
              Product
              <select name="product_id" className={input}>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                    {p.supplier_id
                      ? ` (now: ${name.get(p.supplier_id) ?? "?"})`
                      : ""}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col text-xs">
              Supplier
              <select name="supplier_id" className={input}>
                <option value="">No supplier</option>
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
          </ActionForm>
        </div>
      )}
    </section>
  );
}
