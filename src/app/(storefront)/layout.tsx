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
      <header className="sticky top-0 z-10 border-b border-[var(--line)] bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3">
          <Link href="/" className="text-xl font-bold tracking-tight">
            {name}
          </Link>
          <nav
            aria-label="Main"
            className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-neutral-600 [&_a:hover]:text-black"
          >
            <Link href="/products">All products</Link>
            {categories.slice(0, 5).map((c) => (
              <Link key={c.id} href={`/products?category=${c.slug}`}>
                {c.name}
              </Link>
            ))}
            <Link href="/track">Track order</Link>
            <Link href="/account">Account</Link>
            <span className="font-semibold text-black">
              <CartLink />
            </span>
          </nav>
        </div>
      </header>
      <div className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        {children}
      </div>
      <footer className="mt-8 border-t border-[var(--line)] bg-[var(--soft)]">
        <div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-4 px-4 py-8 text-sm text-neutral-600">
          <div>
            <p className="font-semibold text-black">{name}</p>
            <p>Cash on delivery across Pakistan.</p>
          </div>
          <nav aria-label="Footer" className="flex gap-5">
            <Link href="/products">Shop</Link>
            <Link href="/track">Track order</Link>
            <Link href="/account">Account</Link>
          </nav>
          <p className="w-full text-xs text-neutral-500">
            © {new Date().getFullYear()} {name}
          </p>
        </div>
      </footer>
    </>
  );
}
