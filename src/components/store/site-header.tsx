"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { CartLink } from "@/modules/cart/cart-link";
import { Icon } from "./icon";

const LINKS = [
  { href: "/", label: "Home" },
  { href: "/products", label: "Shop" },
  { href: "/#categories", label: "Categories" },
  { href: "/#why-us", label: "About Us" },
  { href: "/contact", label: "Contact" },
];

export function Brand({ className = "" }: { className?: string }) {
  return (
    <span className={`flex items-center gap-2.5 ${className}`}>
      <span className="whitespace-nowrap font-display text-headline-sm uppercase tracking-tight text-on-surface">
        THE GYM STORE
      </span>
    </span>
  );
}

const iconBtn =
  "inline-flex h-10 w-10 items-center justify-center rounded-full border border-outline-variant bg-surface-container text-on-surface transition-transform duration-state-change ease-state-change hover:border-primary hover:text-primary active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary";

export function SiteHeader() {
  const path = usePathname();
  const [search, setSearch] = useState(false);
  const [menu, setMenu] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (
        e.key !== "/" ||
        e.metaKey ||
        e.ctrlKey ||
        (t &&
          (t.isContentEditable ||
            ["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName)))
      )
        return;
      e.preventDefault();
      setSearch(true);
      setTimeout(() => inputRef.current?.focus(), 50);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  return (
    <header className="sticky top-0 z-40 w-full border-b border-outline-variant glass-strong !border-x-0 !border-t-0">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-gutter-md px-gutter-md sm:h-20 sm:px-gutter-lg">
        <Link
          href="/"
          aria-label="The Gym Store home"
          className="shrink-0 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <Brand />
        </Link>
        <nav
          aria-label="Primary Navigation"
          className="hidden items-center gap-gutter-xl lg:flex"
        >
          {LINKS.map((l) => (
            <Link
              key={l.label}
              href={l.href}
              className={`whitespace-nowrap font-label text-label-lg transition-colors duration-state-change hover:text-primary ${l.href === "/" && path === "/" ? "text-on-surface" : l.href === path ? "text-on-surface" : "text-on-surface-variant"}`}
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <form
            action="/products"
            role="search"
            data-open={search}
            className="fx-search relative flex h-10 items-center rounded-full border border-outline-variant bg-surface-container"
          >
            <button
              type={search ? "submit" : "button"}
              aria-label={search ? "Search" : "Open search"}
              aria-expanded={search}
              onClick={(e) => {
                if (!search) {
                  e.preventDefault();
                  setSearch(true);
                  setTimeout(() => inputRef.current?.focus(), 50);
                }
              }}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-on-surface hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <Icon name="search" />
            </button>
            <input
              ref={inputRef}
              name="q"
              type="search"
              tabIndex={search ? 0 : -1}
              aria-label="Search products"
              placeholder="Search gear (press /)"
              onBlur={(e) => {
                if (!e.target.value) setSearch(false);
              }}
              onKeyDown={(e) => {
                if (e.key === "Escape") setSearch(false);
              }}
              className="min-w-0 flex-1 bg-transparent pr-3 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:outline-none"
            />
          </form>
          <Link
            href="/account"
            aria-label="My Account"
            className={`hidden sm:inline-flex ${iconBtn}`}
          >
            <Icon name="person" />
          </Link>
          <CartLink className={iconBtn} />
          <button
            type="button"
            aria-label="Open navigation menu"
            aria-expanded={menu}
            onClick={() => setMenu((m) => !m)}
            className={`lg:hidden ${iconBtn}`}
          >
            <Icon name={menu ? "close" : "menu"} />
          </button>
        </div>
      </div>
      {menu && (
        <div
          className="fx-menu glass-strong absolute right-3 top-[68px] z-50 w-64 rounded-lg p-4 lg:hidden"
          onKeyDown={(e) => e.key === "Escape" && setMenu(false)}
        >
          <nav aria-label="Mobile navigation" className="flex flex-col">
            {[
              ...LINKS,
              { href: "/wishlist", label: "Saved items" },
              { href: "/account", label: "Account" },
              { href: "/track", label: "Track Order" },
            ].map((l) => (
              <Link
                key={l.label}
                href={l.href}
                onClick={() => setMenu(false)}
                className="rounded px-2 py-2.5 font-label text-label-lg text-on-surface-variant hover:bg-white/5 hover:text-on-surface"
              >
                {l.label}
              </Link>
            ))}
            <Link
              href="/products"
              onClick={() => setMenu(false)}
              className="mt-2 rounded bg-primary px-4 py-3 text-center font-label text-label-lg uppercase tracking-wider text-on-primary"
            >
              Shop now
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
