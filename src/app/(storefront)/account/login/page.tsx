import { redirect } from "next/navigation";
import { getCustomer } from "@/lib/customer";
import { safeNext } from "@/lib/safe-redirect";
import { EmailOption, GoogleButton, LoginForm } from "../auth-forms";

export const metadata = {
  title: "Log in",
  robots: { index: false, follow: false },
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const sp = await searchParams;
  const next = safeNext(sp.next);
  if (await getCustomer()) redirect(next);
  return (
    <main className="mx-auto max-w-sm space-y-4">
      <h1 className="text-2xl font-semibold">Log in</h1>
      {sp.error === "oauth" && (
        <p role="alert" className="text-sm text-red-600">
          Google sign-in did not work. Please try again or use your email.
        </p>
      )}
      <GoogleButton next={next} label="Continue with Google" />
      <EmailOption summary="Or log in with email">
        <LoginForm next={next} />
      </EmailOption>
      <p className="text-xs text-neutral-500">
        You can also check out without an account.
      </p>
    </main>
  );
}
