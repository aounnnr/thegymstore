"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { CartLink } from "@/modules/cart/cart-link";
import { Icon } from "./icon";

const LINKS = [
  { href: "/", label: "Home" },
  { href: "/products", label: "Shop" },
  { href: "/#categories", label: "Categories" },
  { href: "/#why-us", label: "About Us" },
  { href: "#footer", label: "Contact" },
];

export function Brand({ className = "" }: { className?: string }) {
  return (
    <span className={`flex items-center gap-2.5 ${className}`}>
      <span className="flex h-8 w-8 items-center justify-center rounded-sm bg-primary">
        <Icon name="fitness_center" size={20} className="text-on-primary" />
      </span>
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
  return (
    <header className="sticky top-0 z-40 w-full border-b border-outline-variant bg-surface/85 backdrop-blur-md">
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
          <button
            type="button"
            aria-label="Search products"
            aria-expanded={search}
            onClick={() => setSearch((s) => !s)}
            className={iconBtn}
          >
            <Icon name="search" />
          </button>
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
      {search && (
        <div className="border-t border-outline-variant bg-surface-container">
          <form
            action="/products"
            className="mx-auto flex max-w-3xl items-center gap-gutter-sm px-gutter-md py-gutter-md"
          >
            <div className="relative flex flex-1 items-center">
              <Icon
                name="search"
                className="absolute left-3.5 text-on-surface-variant"
              />
              <input
                name="q"
                type="search"
                autoFocus
                aria-label="Search products"
                placeholder="Search dumbbells, barbells, lifting belts, shakers..."
                className="w-full rounded border border-outline-variant bg-surface py-2.5 pl-11 pr-4 font-body text-body-md text-on-surface placeholder:text-on-surface-variant/60 focus:border-primary"
              />
            </div>
            <button
              type="button"
              aria-label="Close search"
              onClick={() => setSearch(false)}
              className="inline-flex h-10 w-10 items-center justify-center rounded border border-outline-variant bg-surface-container-high text-on-surface-variant hover:text-on-surface"
            >
              <Icon name="close" />
            </button>
          </form>
        </div>
      )}
      {menu && (
        <div className="border-t border-outline-variant bg-surface-container px-gutter-md py-gutter-md lg:hidden">
          <nav className="flex flex-col gap-3">
            {[
              ...LINKS,
              { href: "/account", label: "Account" },
              { href: "/track", label: "Track Order" },
            ].map((l) => (
              <Link
                key={l.label}
                href={l.href}
                onClick={() => setMenu(false)}
                className="py-1.5 font-label text-label-lg text-on-surface-variant hover:text-on-surface"
              >
                {l.label}
              </Link>
            ))}
          </nav>
        </div>
      )}
    </header>
  );
}
