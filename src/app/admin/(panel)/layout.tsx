import Link from "next/link";
import { requireAdmin } from "@/lib/admin/auth";
import { logoutAction } from "./actions";

export const metadata = {
  title: "Admin",
  robots: { index: false, follow: false },
};

export default async function PanelLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireAdmin(); // second check, in addition to the proxy
  return (
    <div className="min-h-screen">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b px-6 py-3">
        <nav className="flex items-center gap-5 text-sm">
          <Link href="/admin" className="font-semibold">
            Store admin
          </Link>
          <Link href="/admin/orders">Orders</Link>
          <Link href="/admin/products">Products</Link>
          <Link href="/admin/categories">Categories</Link>
          <Link href="/" target="_blank" className="text-neutral-500">
            View store
          </Link>
        </nav>
        <form action={logoutAction}>
          <button type="submit" className="text-sm underline">
            Sign out
          </button>
        </form>
      </header>
      <div className="mx-auto max-w-5xl p-6">{children}</div>
    </div>
  );
}
