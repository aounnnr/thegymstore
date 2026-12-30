import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/admin/auth";
import { LoginForm } from "./login-form";

export const metadata = {
  title: "Admin sign in",
  robots: { index: false, follow: false },
};

export default async function LoginPage() {
  if (await isAdmin()) redirect("/admin");
  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-6 px-4">
      <div>
        <p className="font-[Mulish] text-sm font-bold">THE GYM STORE</p>
        <p className="text-xs text-[var(--a-muted)]">Pakistan Admin</p>
      </div>
      <div className="card space-y-5">
        <h1>Admin sign in</h1>
        <LoginForm twoStep={Boolean(process.env.ADMIN_TOTP_SECRET)} />
      </div>
    </main>
  );
}
