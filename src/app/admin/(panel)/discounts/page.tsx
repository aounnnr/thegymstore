import { requireAdmin } from "@/lib/admin/auth";
import { ActionForm } from "@/components/action-form";
import { listCoupons } from "@/modules/ops/repository";
import { formatPkr } from "@/modules/catalog/helpers";
import {
  createCouponAction,
  deleteCouponAction,
  toggleCouponAction,
} from "./actions";

export const metadata = { title: "Discounts & Coupons" };
const input = "rounded border border-neutral-300 px-2 py-1 text-sm";

export default async function DiscountsPage() {
  await requireAdmin();
  const coupons = await listCoupons();
  return (
    <section className="space-y-6">
      <h1 className="text-2xl font-semibold">Discounts &amp; Coupons</h1>
      <p className="text-sm opacity-70">
        Customers enter the code at checkout. The discount applies to the items
        subtotal (not shipping) and is checked again by the database when the
        order is placed.
      </p>
      <ActionForm
        action={createCouponAction}
        submitLabel="Create coupon"
        className="flex flex-wrap items-end gap-3 rounded border p-4"
      >
        <label className="flex flex-col text-xs">
          Code
          <input
            name="code"
            required
            placeholder="WELCOME10"
            className={input}
          />
        </label>
        <label className="flex flex-col text-xs">
          Type
          <select name="kind" className={input}>
            <option value="percent">Percent off</option>
            <option value="fixed">PKR off</option>
          </select>
        </label>
        <label className="flex flex-col text-xs">
          Value
          <input
            name="value"
            type="number"
            min={1}
            step={1}
            required
            className={input}
          />
        </label>
        <label className="flex flex-col text-xs">
          Minimum subtotal (PKR)
          <input
            name="min_subtotal"
            type="number"
            min={0}
            defaultValue={0}
            className={input}
          />
        </label>
        <label className="flex flex-col text-xs">
          Max uses (blank = unlimited)
          <input name="max_uses" type="number" min={1} className={input} />
        </label>
        <label className="flex flex-col text-xs">
          Expires on (optional)
          <input name="expires_at" type="date" className={input} />
        </label>
      </ActionForm>

      <div className="space-y-2">
        {coupons.map((c) => {
          const expired = c.expires_at && new Date(c.expires_at) < new Date();
          const used = c.max_uses !== null && c.used_count >= c.max_uses;
          return (
            <div
              key={c.id}
              className="flex flex-wrap items-center gap-3 rounded border p-3 text-sm"
            >
              <strong className="font-mono">{c.code}</strong>
              <span>
                {c.kind === "percent"
                  ? `${c.value}% off`
                  : `${formatPkr(c.value)} off`}
              </span>
              {c.min_subtotal > 0 && (
                <span>min {formatPkr(c.min_subtotal)}</span>
              )}
              <span>
                used {c.used_count}
                {c.max_uses !== null ? ` / ${c.max_uses}` : ""}
              </span>
              {c.expires_at && (
                <span>
                  {expired ? "expired" : "expires"}{" "}
                  {new Date(c.expires_at).toLocaleDateString("en-GB", {
                    timeZone: "Asia/Karachi",
                  })}
                </span>
              )}
              <span className="opacity-70">
                {!c.is_active
                  ? "Off"
                  : expired
                    ? "Expired"
                    : used
                      ? "Used up"
                      : "Live"}
              </span>
              <ActionForm
                action={toggleCouponAction}
                submitLabel={c.is_active ? "Turn off" : "Turn on"}
              >
                <input type="hidden" name="id" value={c.id} />
                <input
                  type="hidden"
                  name="active"
                  value={c.is_active ? "0" : "1"}
                />
              </ActionForm>
              <ActionForm
                action={deleteCouponAction}
                submitLabel="Delete"
                danger
                confirm="Delete this coupon? Past orders keep their discount."
              >
                <input type="hidden" name="id" value={c.id} />
              </ActionForm>
            </div>
          );
        })}
        {coupons.length === 0 && <p className="text-sm">No coupons yet.</p>}
      </div>
    </section>
  );
}
