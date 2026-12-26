import "server-only";
import { redirect } from "next/navigation";
import { customerClient } from "@/lib/supabase/server";

export interface Customer {
  id: string;
  email: string | null;
}

/** The signed-in customer, verified with Supabase (not just read from a cookie), or null. */
export async function getCustomer(): Promise<Customer | null> {
  try {
    const { data, error } = await (await customerClient()).auth.getUser();
    if (error || !data.user) return null;
    return { id: data.user.id, email: data.user.email ?? null };
  } catch {
    return null;
  }
}

export async function requireCustomer(next = "/account"): Promise<Customer> {
  const c = await getCustomer();
  if (!c) redirect(`/account/login?next=${encodeURIComponent(next)}`);
  return c;
}
