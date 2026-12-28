import { requireAdmin } from "@/lib/admin/auth";
import { ActionForm } from "@/components/action-form";
import { listStock } from "@/modules/ops/repository";
import { saveStockAction } from "./actions";

export const metadata = { title: "Inventory" };
const input = "w-28 rounded border border-neutral-300 px-2 py-1 text-sm";

export default async function InventoryPage() {
  await requireAdmin();
  const rows = await listStock();
  const low = rows.filter(
    (r) =>
      r.stock_quantity !== null && r.stock_quantity <= r.low_stock_threshold,
  );
  return (
    <section className="space-y-6">
      <h1 className="text-2xl font-semibold">Inventory</h1>
      <p className="text-sm opacity-70">
        Stock counts are optional and manual: leave blank for items you do not
        count. Orders do not change them automatically. Unchecking
        &quot;Available&quot; hides the variant from customers immediately.
      </p>
      {low.length > 0 && (
        <p
          role="status"
          className="rounded border border-yellow-600 p-3 text-sm"
        >
          Low or out of stock: {low.map((r) => r.product).join(", ")}
        </p>
      )}
      <div className="space-y-2">
        {rows.map((r) => {
          const label = Object.entries(r.options)
            .map(([k, v]) => `${k}: ${v}`)
            .join(", ");
          const isLow =
            r.stock_quantity !== null &&
            r.stock_quantity <= r.low_stock_threshold;
          return (
            <ActionForm
              key={r.id}
              action={saveStockAction}
              submitLabel="Save"
              className="flex flex-wrap items-end gap-3 rounded border p-3"
            >
              <input type="hidden" name="id" value={r.id} />
              <div className="min-w-48 flex-1 text-sm">
                <div className="font-medium">{r.product}</div>
                <div className="text-xs opacity-70">{label || "Default"}</div>
                {isLow && (
                  <div className="text-xs text-yellow-500">
                    {r.stock_quantity === 0 ? "Out of stock" : "Low stock"}
                  </div>
                )}
              </div>
              <label className="flex flex-col text-xs">
                In stock
                <input
                  name="stock_quantity"
                  type="number"
                  min={0}
                  defaultValue={r.stock_quantity ?? ""}
                  placeholder="not tracked"
                  className={input}
                />
              </label>
              <label className="flex flex-col text-xs">
                Low at
                <input
                  name="low_stock_threshold"
                  type="number"
                  min={0}
                  defaultValue={r.low_stock_threshold}
                  className={input}
                />
              </label>
              <label className="flex items-center gap-1 text-xs">
                <input
                  type="checkbox"
                  name="is_available"
                  defaultChecked={r.is_available}
                />
                Available
              </label>
            </ActionForm>
          );
        })}
        {rows.length === 0 && <p className="text-sm">No variants yet.</p>}
      </div>
    </section>
  );
}
