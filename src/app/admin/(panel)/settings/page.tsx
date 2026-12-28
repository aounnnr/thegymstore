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
