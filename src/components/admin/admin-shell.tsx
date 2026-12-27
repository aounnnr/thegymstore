"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/store/icon";

const NAV = [
  { href: "/admin", label: "Dashboard", icon: "dashboard" },
  { href: "/admin/products", label: "Products", icon: "inventory_2" },
  { href: "/admin/categories", label: "Categories", icon: "category" },
  { href: "/admin/orders", label: "Orders", icon: "shopping_bag", badge: true },
];

const TITLES: Record<string, string> = {
  "/admin": "Dashboard Overview",
  "/admin/products": "Products",
  "/admin/categories": "Categories",
  "/admin/orders": "Orders",
};

export function AdminShell({
  pending,
  logout,
  children,
}: {
  pending: number;
  logout: () => Promise<void>;
  children: React.ReactNode;
}) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const section = NAV.find((n) =>
    n.href === "/admin" ? path === "/admin" : path.startsWith(n.href),
  );
  const title = TITLES[section?.href ?? ""] ?? "Admin";
  const today = new Date().toLocaleDateString("en-GB", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Karachi",
  });
  return (
    <div className="flex min-h-screen">
      {open && (
        <button
          aria-label="Close menu"
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-30 bg-black/60 lg:hidden"
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-[var(--a-line)] bg-[var(--a-side)] transition-transform lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${open ? "translate-x-0" : "-translate-x-full"}`}
      >
        <div className="flex h-16 items-center gap-3 border-b border-[var(--a-line)] px-4">
          <div>
            <p className="font-[Mulish] text-sm font-bold leading-tight">
              THE GYM STORE
            </p>
            <p className="text-xs text-[var(--a-muted)]">Pakistan Admin</p>
          </div>
        </div>
        <nav aria-label="Admin" className="flex-1 space-y-1 p-2">
          {NAV.map((n) => {
            const active = section?.href === n.href;
            return (
              <Link
                key={n.href}
                href={n.href}
                onClick={() => setOpen(false)}
                className={`flex items-center gap-3 rounded-lg border px-3 py-2.5 text-sm font-semibold transition-colors ${active ? "border-[#68000a] bg-[#410007] text-white" : "border-transparent text-[var(--a-muted)] hover:bg-[var(--a-elev)] hover:text-white"}`}
              >
                <Icon
                  name={n.icon}
                  size={18}
                  className={active ? "text-[var(--a-primary)]" : ""}
                />
                <span className="flex-1">{n.label}</span>
                {n.badge && pending > 0 && (
                  <span className="rounded-full bg-[var(--a-primary)] px-2 py-0.5 text-xs font-bold text-white">
                    {pending}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
        <div className="space-y-1 border-t border-[var(--a-line)] p-2">
          <Link
            href="/"
            target="_blank"
            className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold text-[var(--a-muted)] hover:bg-[var(--a-elev)] hover:text-white"
          >
            <Icon name="storefront" size={18} />
            View store
          </Link>
          <form action={logout}>
            <button
              type="submit"
              className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold text-[var(--a-primary)] hover:bg-[var(--a-elev)]"
            >
              <Icon name="logout" size={18} />
              Logout
            </button>
          </form>
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-[var(--a-line)] bg-[var(--a-bg)]/85 px-4 backdrop-blur-md sm:px-6">
          <button
            type="button"
            aria-label="Open menu"
            onClick={() => setOpen(true)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--a-line)] bg-[var(--a-card)] lg:hidden"
          >
            <Icon name="menu" size={20} />
          </button>
          <div className="min-w-0">
            <p className="hidden text-xs text-[var(--a-muted)] sm:block">
              THE GYM STORE &rsaquo; {section?.label ?? "Admin"}
            </p>
            <p className="truncate font-[Mulish] text-lg font-bold leading-tight">
              {title}
            </p>
          </div>
          <form
            action="/admin/orders"
            className="relative ml-auto hidden max-w-xs flex-1 items-center md:flex"
          >
            <Icon
              name="search"
              size={18}
              className="absolute left-3 text-[var(--a-muted)]"
            />
            <input
              name="q"
              aria-label="Search orders"
              placeholder="Search orders: number, phone, name"
              className="w-full !pl-9"
            />
          </form>
          <span className="hidden items-center gap-2 rounded-lg border border-[var(--a-line)] bg-[var(--a-card)] px-3 py-2 text-xs text-[var(--a-muted)] xl:flex">
            <Icon name="calendar_today" size={16} />
            {today}
          </span>
          <Link
            href="/admin/products/new"
            className="ml-auto inline-flex items-center gap-1.5 rounded-lg bg-[var(--a-primary)] px-4 py-2.5 text-sm font-bold text-white hover:bg-[var(--a-primary-hover)] md:ml-0"
          >
            <Icon name="add" size={18} />
            <span className="hidden sm:inline">Add product</span>
          </Link>
          <span className="hidden items-center gap-2 rounded-lg border border-[var(--a-line)] bg-[var(--a-card)] py-1.5 pl-2 pr-3 sm:flex">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--a-elev)]">
              <Icon name="person" size={18} />
            </span>
            <span className="text-xs font-semibold">Admin</span>
          </span>
        </header>
        <main className="mx-auto w-full max-w-[1400px] flex-1 p-4 sm:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
