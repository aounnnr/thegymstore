"use server";

import { redirect } from "next/navigation";
import { clientIp } from "@/lib/request-ip";
import { safeNext } from "@/lib/safe-redirect";
import { customerClient } from "@/lib/supabase/server";
import {
  authErrorMessage,
  loginSchema,
  signupSchema,
} from "@/modules/accounts/schemas";
import { rateLimit } from "@/modules/orders/customer-repository";

export type AuthState = {
  error?: string;
  notice?: string;
  fields?: { name?: string; email?: string };
};

async function allowed(kind: string): Promise<boolean> {
  try {
    return await rateLimit(`auth-${kind}:${await clientIp()}`, 900, 20);
  } catch {
    return false; // fail closed
  }
}

export async function signupAction(
  _prev: AuthState,
  fd: FormData,
): Promise<AuthState> {
  const fields = {
    name: String(fd.get("name") ?? "").slice(0, 100),
    email: String(fd.get("email") ?? "").slice(0, 254),
  };
  const parsed = signupSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success)
    return {
      error: parsed.error.issues[0]?.message ?? "Please check your details.",
      fields,
    };
  if (!(await allowed("signup")))
    return {
      error: "Too many attempts. Please wait a few minutes and try again.",
      fields,
    };

  const { name, email, password } = parsed.data;
  const { data, error } = await (
    await customerClient()
  ).auth.signUp({ email, password, options: { data: { full_name: name } } });
  if (error)
    return { error: authErrorMessage(error.message, "signup"), fields };
  if (!data.session) {
    return {
      notice:
        "Your account was created. Please confirm your email address, then log in.",
      fields,
    };
  }
  redirect(safeNext(String(fd.get("next") ?? "")));
}

export async function loginAction(
  _prev: AuthState,
  fd: FormData,
): Promise<AuthState> {
  const fields = { email: String(fd.get("email") ?? "").slice(0, 254) };
  const parsed = loginSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success)
    return {
      error: parsed.error.issues[0]?.message ?? "Please check your details.",
      fields,
    };
  if (!(await allowed("login")))
    return {
      error: "Too many attempts. Please wait a few minutes and try again.",
      fields,
    };

  const { error } = await (
    await customerClient()
  ).auth.signInWithPassword(parsed.data);
  if (error) return { error: authErrorMessage(error.message, "login"), fields };
  redirect(safeNext(String(fd.get("next") ?? "")));
}

export async function logoutAction() {
  await (await customerClient()).auth.signOut({ scope: "local" });
  redirect("/");
}
