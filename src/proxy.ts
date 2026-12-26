import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { ADMIN_COOKIE, verifySessionToken } from "@/lib/admin/session";

/** Keeps a signed-in customer's session fresh. Only runs when a Supabase cookie is present. */
async function refreshCustomerSession(request: NextRequest) {
  if (!request.cookies.getAll().some((c) => c.name.startsWith("sb-")))
    return NextResponse.next();
  let response = NextResponse.next({ request });
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (list) => {
          for (const { name, value } of list) request.cookies.set(name, value);
          response = NextResponse.next({ request });
          for (const { name, value, options } of list)
            response.cookies.set(name, value, options);
        },
      },
    },
  );
  try {
    await supabase.auth.getUser();
  } catch {
    // If Supabase is unreachable the page itself shows the signed-out state.
  }
  return response;
}

export async function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;
  if (path.startsWith("/admin")) {
    // Keeps signed-out visitors out of /admin. Pages and actions check again on the server.
    if (path === "/admin/login") return NextResponse.next();
    const ok = await verifySessionToken(
      request.cookies.get(ADMIN_COOKIE)?.value,
      process.env.SESSION_SECRET,
    );
    return ok
      ? NextResponse.next()
      : NextResponse.redirect(new URL("/admin/login", request.url));
  }
  return refreshCustomerSession(request);
}

export const config = {
  matcher: ["/admin/:path*", "/account/:path*", "/checkout"],
};
