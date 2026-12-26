import Link from "next/link";
import { getCategories, getSettings } from "@/modules/storefront/queries";
import { CartLink } from "@/modules/cart/cart-link";
import { UtmCapture } from "@/modules/cart/utm-capture";

export const dynamic = "force-dynamic";

export default async function StorefrontLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [settings, categories] = await Promise.all([
    getSettings().catch(() => null),
    getCategories().catch(() => []),
  ]);
  const name = settings?.store_name ?? "TheGYMStore";
  return (
    <>
      <UtmCapture />
      <header className="border-b">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <Link href="/" className="text-lg font-semibold">
            {name}
          </Link>
          <nav aria-label="Main" className="flex flex-wrap gap-4 text-sm">
            <Link href="/products">All products</Link>
            {categories.slice(0, 6).map((c) => (
              <Link key={c.id} href={`/products?category=${c.slug}`}>
                {c.name}
              </Link>
            ))}
            <Link href="/track">Track order</Link>
            <Link href="/account">Account</Link>
            <CartLink />
          </nav>
        </div>
      </header>
      <div className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">
        {children}
      </div>
      <footer className="border-t py-6 text-center text-xs text-neutral-500">
        © {new Date().getFullYear()} {name}. Cash on delivery across Pakistan.
      </footer>
    </>
  );
}
