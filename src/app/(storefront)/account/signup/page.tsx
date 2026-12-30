import { redirect } from "next/navigation";
import { getCustomer } from "@/lib/customer";
import { safeNext } from "@/lib/safe-redirect";
import { EmailOption, GoogleButton, SignupForm } from "../auth-forms";

export const metadata = {
  title: "Create an account",
  robots: { index: false, follow: false },
};

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const sp = await searchParams;
  const next = safeNext(sp.next);
  if (await getCustomer()) redirect(next);
  return (
    <main className="mx-auto max-w-sm space-y-4">
      <h1 className="text-2xl font-semibold">Create an account</h1>
      <p className="text-sm text-neutral-600">
        Save your details and see your orders. You can still check out without
        an account.
      </p>
      <GoogleButton next={next} label="Sign up with Google" />
      <EmailOption summary="Or sign up with email">
        <SignupForm next={next} />
      </EmailOption>
    </main>
  );
}
