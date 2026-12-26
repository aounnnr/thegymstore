import { NextResponse } from "next/server";
import { safeNext } from "@/lib/safe-redirect";
import { customerClient } from "@/lib/supabase/server";

// Google (and other providers) send the customer back here with a one-time code.
export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const next = safeNext(url.searchParams.get("next"));
  if (code) {
    const { error } = await (
      await customerClient()
    ).auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(next, url.origin));
  }
  return NextResponse.redirect(
    new URL("/account/login?error=oauth", url.origin),
  );
}
