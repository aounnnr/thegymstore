import Link from "next/link";

export const metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-[70vh] max-w-xl flex-col items-center justify-center gap-5 px-4 text-center">
      <p className="font-mono text-sm opacity-70">404</p>
      <h1 className="text-3xl font-bold tracking-tight">
        We could not find that page
      </h1>
      <p className="opacity-80">
        The link may be old or mistyped. Try a search, or head to one of these.
      </p>
      <form action="/products" role="search" className="flex w-full gap-2">
        <input
          name="q"
          type="search"
          aria-label="Search products"
          placeholder="Search products"
          className="min-w-0 flex-1 rounded border border-neutral-400 bg-transparent px-3 py-2"
        />
        <button className="rounded bg-[#e31837] px-4 py-2 font-semibold text-white">
          Search
        </button>
      </form>
      <nav className="flex flex-wrap justify-center gap-4 text-sm underline">
        <Link href="/">Home</Link>
        <Link href="/products">Shop all</Link>
        <Link href="/track">Track an order</Link>
        <Link href="/contact">Contact us</Link>
      </nav>
    </main>
  );
}
