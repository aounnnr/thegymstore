"use server";

import { revalidatePath } from "next/cache";
import { requireCustomer } from "@/lib/customer";
import type { FormState } from "@/components/action-form";
import { addressSchema, profileSchema } from "@/modules/accounts/schemas";
import {
  deleteAddress,
  saveAddress,
  saveProfile,
} from "@/modules/accounts/repository";

async function guarded(
  fn: (userId: string) => Promise<FormState>,
): Promise<FormState> {
  const c = await requireCustomer();
  try {
    const r = await fn(c.id);
    revalidatePath("/account");
    revalidatePath("/checkout");
    return r;
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Something went wrong." };
  }
}

export async function saveProfileAction(
  _p: FormState,
  fd: FormData,
): Promise<FormState> {
  return guarded(async (userId) => {
    const parsed = profileSchema.safeParse(Object.fromEntries(fd));
    if (!parsed.success)
      return {
        error: parsed.error.issues[0]?.message ?? "Please check your details.",
      };
    await saveProfile(userId, parsed.data);
    return { ok: "Saved." };
  });
}

export async function saveAddressAction(
  _p: FormState,
  fd: FormData,
): Promise<FormState> {
  return guarded(async (userId) => {
    const parsed = addressSchema.safeParse(Object.fromEntries(fd));
    if (!parsed.success)
      return {
        error: parsed.error.issues[0]?.message ?? "Please check the address.",
      };
    const id = String(fd.get("id") ?? "");
    await saveAddress(
      userId,
      /^[0-9a-f-]{36}$/.test(id) ? id : null,
      parsed.data,
    );
    return { ok: "Saved." };
  });
}

export async function deleteAddressAction(
  _p: FormState,
  fd: FormData,
): Promise<FormState> {
  return guarded(async () => {
    await deleteAddress(String(fd.get("id")));
    return { ok: "Deleted." };
  });
}
