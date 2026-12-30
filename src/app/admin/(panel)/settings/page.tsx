import { requireAdmin } from "@/lib/admin/auth";
import { ActionForm } from "@/components/action-form";
import { getSettings } from "@/modules/storefront/queries";
import { loadAiConfig } from "@/modules/ai/config";
import { saveSettingsAction } from "./actions";

export const metadata = { title: "Settings" };
const input = "rounded border border-neutral-300 px-2 py-1 text-sm";

export default async function SettingsPage() {
  await requireAdmin();
  const s = await getSettings();
  const ai = await loadAiConfig();
  return (
    <section className="space-y-8">
      <h1 className="text-2xl font-semibold">Settings</h1>

      <ActionForm
        action={saveSettingsAction}
        submitLabel="Save settings"
        className="max-w-xl space-y-4 rounded border p-4"
      >
        <label className="flex flex-col text-xs">
          Store name
          <input
            name="store_name"
            defaultValue={s.store_name}
            required
            className={input}
          />
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            name="shipping_fee_enabled"
            defaultChecked={s.shipping_fee_enabled}
          />
          Charge a shipping fee
        </label>
        <label className="flex flex-col text-xs">
          Shipping fee (PKR, whole number)
          <input
            name="shipping_fee_amount"
            type="number"
            min={0}
            step={1}
            defaultValue={s.shipping_fee_amount}
            className={input}
          />
        </label>
        <p className="text-xs opacity-70">
          Shown to customers as a separate line and added to the total.
        </p>
        <details className="rounded border p-3">
          <summary className="cursor-pointer font-semibold">
            Business details
          </summary>
          <div className="mt-3 space-y-3">
            <p className="text-xs opacity-70">
              Shown on the Contact page and footer, and used in the legal pages.
              Leave a field empty to hide it. Use only real, working details.
            </p>
            {(
              [
                ["business_name", "Legal / trading name", s.business.name],
                ["business_address", "Business address", s.business.address],
                [
                  "business_phone",
                  "Phone (customers can call this)",
                  s.business.phone,
                ],
                ["business_email", "Contact email", s.business.email],
                [
                  "business_hours",
                  "Hours (for example Mon-Sat 10am-7pm)",
                  s.business.hours,
                ],
              ] as const
            ).map(([name, label, value]) => (
              <label key={name} className="flex flex-col text-xs">
                {label}
                <input name={name} defaultValue={value} className={input} />
              </label>
            ))}
          </div>
        </details>
        <details
          className="rounded border p-3"
          open={
            s.offers.freeShippingThreshold > 0 ||
            s.offers.tiers.length > 0 ||
            s.deliveryDays.min > 0
          }
        >
          <summary className="cursor-pointer font-semibold">
            Offers and delivery estimate (optional)
          </summary>
          <div className="mt-3 space-y-3 text-xs">
            <p className="opacity-70">
              Everything here starts switched off. Only set what you will
              honour: customers are charged exactly what the cart shows.
            </p>
            <label className="flex flex-col">
              Free shipping on items worth (PKR, after bundle savings). 0 = off
              <input
                name="free_shipping_threshold"
                type="number"
                min={0}
                step={1}
                defaultValue={s.offers.freeShippingThreshold}
                className={input}
              />
            </label>
            <fieldset className="space-y-2">
              <legend className="font-medium">
                Bundle savings (buy more, save more)
              </legend>
              {[0, 1, 2].map((i) => (
                <div key={i} className="flex flex-wrap items-center gap-2">
                  <span>Buy</span>
                  <input
                    name={`t${i + 1}_qty`}
                    type="number"
                    min={0}
                    defaultValue={s.offers.tiers[i]?.min_qty ?? ""}
                    aria-label={`Tier ${i + 1} quantity`}
                    className={`${input} w-20`}
                  />
                  <span>or more items, save</span>
                  <input
                    name={`t${i + 1}_pct`}
                    type="number"
                    min={0}
                    max={50}
                    defaultValue={s.offers.tiers[i]?.percent ?? ""}
                    aria-label={`Tier ${i + 1} percent`}
                    className={`${input} w-20`}
                  />
                  <span>%</span>
                </div>
              ))}
            </fieldset>
            <div className="flex flex-wrap items-center gap-2">
              <span>Estimated delivery:</span>
              <input
                name="delivery_days_min"
                type="number"
                min={0}
                defaultValue={s.deliveryDays.min || ""}
                aria-label="Minimum working days"
                className={`${input} w-20`}
              />
              <span>to</span>
              <input
                name="delivery_days_max"
                type="number"
                min={0}
                defaultValue={s.deliveryDays.max || ""}
                aria-label="Maximum working days"
                className={`${input} w-20`}
              />
              <span>working days (Sundays skipped). Leave empty to hide.</span>
            </div>
          </div>
        </details>
      </ActionForm>

      <div className="max-w-xl space-y-2 rounded border p-4 text-sm">
        <h2 className="font-semibold">AI providers (read-only)</h2>
        <p className="text-xs opacity-70">
          Keys and model lists are set in your environment (.env / Netlify),
          never here. Key values are never shown.
        </p>
        <ul className="space-y-1">
          {ai.order.map((p) => (
            <li key={p}>
              {p === "groq" ? "Groq" : "OpenAI"}:{" "}
              {ai.keys[p] ? "key set" : "key missing"} — models:{" "}
              {(ai.models[p] ?? []).join(", ") || "none"}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
