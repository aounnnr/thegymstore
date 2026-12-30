"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin/auth";
import type { FormState } from "@/components/action-form";
import { firstError } from "@/modules/catalog/schemas";
import { audit } from "@/modules/catalog/repository";
import { offersSchema } from "@/modules/storefront/offers-schema";
import { settingsSchema } from "@/modules/storefront/settings-schema";
import { serviceClient } from "@/lib/supabase/service";

export async function saveSettingsAction(
  _p: FormState,
  fd: FormData,
): Promise<FormState> {
  await requireAdmin();
  const parsed = settingsSchema.safeParse({
    store_name: fd.get("store_name"),
    shipping_fee_enabled: fd.get("shipping_fee_enabled") === "on",
    shipping_fee_amount: fd.get("shipping_fee_amount"),
    business_name: fd.get("business_name") ?? "",
    business_address: fd.get("business_address") ?? "",
    business_phone: fd.get("business_phone") ?? "",
    business_email: fd.get("business_email") ?? "",
    business_hours: fd.get("business_hours") ?? "",
  });
  if (!parsed.success) return { error: firstError(parsed.error) };
  const offers = offersSchema.safeParse(Object.fromEntries(fd));
  if (!offers.success) return { error: firstError(offers.error) };
  const rows = Object.entries({ ...parsed.data, ...offers.data }).map(
    ([key, value]) => ({
      key,
      value,
    }),
  );
  const { error } = await serviceClient()
    .from("settings")
    .upsert(rows, { onConflict: "key" });
  if (error) return { error: "Could not save settings. Please try again." };
  await audit("settings.update", "settings", null, {
    ...parsed.data,
    ...offers.data,
  });
  revalidatePath("/", "layout");
  return { ok: "Saved." };
}
