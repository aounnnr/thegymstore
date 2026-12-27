import Link from "next/link";
import { getCategories, getSettings } from "@/modules/storefront/queries";
import { Wordmark } from "@/components/wordmark";
import { ChatWidget } from "@/modules/chat/chat-widget";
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
    <div className="store flex flex-1 flex-col">
      <UtmCapture />
      <ChatWidget />
      <header className="sticky top-0 z-10 border-b border-[var(--line)] bg-[#080808]/90 text-white backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3">
          <Link href="/" aria-label={name} className="text-xl">
            <Wordmark className="text-2xl" />
          </Link>
          <nav
            aria-label="Main"
            className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm font-semibold uppercase tracking-wider text-[var(--muted)] [&_a:hover]:text-white"
          >
            <Link href="/products">Shop</Link>
            {categories.slice(0, 4).map((c) => (
              <Link
                key={c.id}
                href={`/products?category=${c.slug}`}
                className="hidden lg:inline"
              >
                {c.name}
              </Link>
            ))}
            <Link href="/track">Track order</Link>
            <Link
              href="/products"
              aria-label="Search products"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--line)] bg-[var(--soft)] text-white hover:border-[var(--brand)] hover:text-[var(--brand)]"
            >
              <svg
                viewBox="0 0 24 24"
                className="h-5 w-5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <circle cx="11" cy="11" r="6.5" />
                <path d="M16 16l4 4" />
              </svg>
            </Link>
            <Link
              href="/account"
              aria-label="My account"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--line)] bg-[var(--soft)] text-white hover:border-[var(--brand)] hover:text-[var(--brand)]"
            >
              <svg
                viewBox="0 0 24 24"
                className="h-5 w-5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <circle cx="12" cy="8" r="4" />
                <path d="M4 20c1-4 4-6 8-6s7 2 8 6" />
              </svg>
            </Link>
            <CartLink />
          </nav>
        </div>
      </header>
      <div className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        {children}
      </div>
      <footer className="mt-8 border-t border-[var(--line)] border-[var(--line)] bg-[var(--soft)] text-[var(--muted)]">
        <div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-4 px-4 py-8 text-sm">
          <div>
            <p className="font-semibold text-white">{name}</p>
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
    </div>
  );
}
