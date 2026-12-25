"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { env } from "@/lib/env";
import { serviceClient } from "@/lib/supabase/service";
import { attemptLogin } from "@/lib/admin/login";
import {
  ADMIN_COOKIE,
  SESSION_TTL_SECONDS,
  createSessionToken,
} from "@/lib/admin/session";

export type LoginState = { error?: string };

const MESSAGES = {
  invalid: "Incorrect password.",
  locked: "Too many attempts. Please wait 15 minutes and try again.",
  unavailable: "Login is temporarily unavailable. Please try again shortly.",
  not_configured: "Admin login is not set up yet. Check the server settings.",
} as const;

export async function loginAction(
  _prev: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const password = String(formData.get("password") ?? "");
  if (!password || password.length > 200) return { error: MESSAGES.invalid };

  const h = await headers();
  const ip =
    h.get("x-nf-client-connection-ip") ??
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    "unknown";

  const result = await attemptLogin(password, ip, {
    passwordHash: process.env.ADMIN_PASSWORD_HASH,
    rateLimit: async (key, windowSeconds, max) => {
      const { data, error } = await serviceClient().rpc("rate_limit_hit", {
        p_key: key,
        p_window_seconds: windowSeconds,
        p_max: max,
      });
      if (error) throw error;
      return data === true;
    },
    audit: async (action, metadata) => {
      await serviceClient()
        .from("audit_logs")
        .insert({ action, entity_type: "admin", metadata });
    },
  });

  if (!result.ok) return { error: MESSAGES[result.reason] };

  const secret = env().SESSION_SECRET;
  if (!secret) return { error: MESSAGES.not_configured };
  const jar = await cookies();
  jar.set(ADMIN_COOKIE, await createSessionToken(secret), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/admin",
    maxAge: SESSION_TTL_SECONDS,
  });
  redirect("/admin");
}
