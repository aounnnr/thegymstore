"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/store/icon";
import { keyFor, Shortcuts } from "./shortcuts";

type NavItem = { href?: string; label: string; icon: string; badge?: boolean };
// Items without an href are planned modules: shown as in the design, but not clickable yet.
const NAV: NavItem[] = [
  { href: "/admin", label: "Dashboard", icon: "dashboard" },
  { href: "/admin/products", label: "Products", icon: "inventory_2" },
  { href: "/admin/categories", label: "Categories", icon: "category" },
  { href: "/admin/inventory", label: "Inventory", icon: "warehouse" },
  { href: "/admin/orders", label: "Orders", icon: "shopping_bag", badge: true },
  { href: "/admin/customers", label: "Customers", icon: "group" },
  { href: "/admin/privacy", label: "Privacy Requests", icon: "shield" },
  { href: "/admin/suppliers", label: "Suppliers", icon: "local_shipping" },
  { href: "/admin/discounts", label: "Discounts & Coupons", icon: "sell" },
  { href: "/admin/reviews", label: "Reviews", icon: "star" },
  { label: "AI Assistant", icon: "auto_awesome" },
  { href: "/admin/analytics", label: "Analytics & Reports", icon: "bar_chart" },
  { href: "/admin/content", label: "Content Management", icon: "web" },
  { href: "/admin/settings", label: "Settings", icon: "settings" },
];

const TITLES: Record<string, string> = {
  "/admin": "Dashboard Overview",
  "/admin/products": "Products",
  "/admin/categories": "Categories",
  "/admin/orders": "Orders",
  "/admin/settings": "Settings",
  "/admin/inventory": "Inventory",
  "/admin/customers": "Customers",
  "/admin/suppliers": "Suppliers",
  "/admin/privacy": "Privacy Requests",
  "/admin/discounts": "Discounts & Coupons",
  "/admin/reviews": "Reviews",
  "/admin/analytics": "Analytics & Reports",
  "/admin/content": "Content Management",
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
  const section = NAV.find(
    (n) =>
      n.href &&
      (n.href === "/admin" ? path === "/admin" : path.startsWith(n.href)),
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
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--a-primary)]">
            <Icon name="fitness_center" size={20} className="text-white" />
          </span>
          <div>
            <p className="font-[Mulish] text-sm font-bold leading-tight">
              THE GYM STORE
            </p>
            <p className="text-xs text-[var(--a-muted)]">Pakistan Admin</p>
          </div>
        </div>
        <Shortcuts />
        <nav aria-label="Admin" className="flex-1 overflow-y-auto py-2">
          {NAV.map((n) => {
            const active = section?.label === n.label;
            const cls = `flex items-center gap-3 border-l-2 px-3.5 py-3 text-sm font-semibold transition-colors`;
            const inner = (
              <>
                <Icon
                  name={n.icon}
                  size={18}
                  className={active ? "text-[var(--a-primary)]" : ""}
                />
                <span className="flex-1 whitespace-nowrap">{n.label}</span>
                {n.badge && pending > 0 && (
                  <span className="rounded-full bg-[var(--a-primary)] px-2 py-0.5 text-xs font-bold text-white">
                    {pending}
                  </span>
                )}
                {n.href && keyFor(n.href) && (
                  <kbd
                    aria-hidden="true"
                    title={`Shortcut: G then ${keyFor(n.href)!.toUpperCase()}`}
                    className="hidden rounded border border-[var(--a-line)] px-1 text-[10px] font-semibold uppercase text-[var(--a-muted)] lg:inline"
                  >
                    G {keyFor(n.href)}
                  </kbd>
                )}
                {!n.href && (
                  <span className="rounded bg-[var(--a-elev)] px-1 py-0.5 text-[9px] font-semibold uppercase tracking-wide">
                    Soon
                  </span>
                )}
              </>
            );
            return n.href ? (
              <Link
                key={n.label}
                href={n.href}
                onClick={() => setOpen(false)}
                className={`${cls} ${active ? "border-[var(--a-primary)] bg-[#410007] text-white" : "border-transparent text-[var(--a-muted)] hover:bg-[var(--a-elev)] hover:text-white"}`}
              >
                {inner}
              </Link>
            ) : (
              <span
                key={n.label}
                aria-disabled="true"
                title="Coming in a later module"
                className={`${cls} cursor-not-allowed border-transparent text-[var(--a-muted)]/60`}
              >
                {inner}
              </span>
            );
          })}
        </nav>
        <div className="border-t border-[var(--a-line)] py-2">
          <Link
            href="/"
            target="_blank"
            className="flex items-center gap-3 border-l-2 border-transparent px-4 py-3 text-sm font-semibold text-[var(--a-muted)] hover:bg-[var(--a-elev)] hover:text-white"
          >
            <Icon name="storefront" size={18} />
            View store
          </Link>
          <span
            aria-disabled="true"
            className="flex cursor-not-allowed items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold text-[var(--a-muted)]/60"
          >
            <Icon name="account_circle" size={18} />
            Admin Profile
          </span>
          <form action={logout}>
            <button
              type="submit"
              className="flex w-full items-center gap-3 border-l-2 border-transparent px-4 py-3 text-sm font-semibold text-[var(--a-primary)] hover:bg-[var(--a-elev)]"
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
              placeholder="Search orders (press /)"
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
            <span className="hidden sm:inline">Quick Action</span>
          </Link>
          <Link
            href="/admin/orders?status=pending_verification"
            aria-label={
              pending > 0
                ? `${pending} orders waiting for a call`
                : "Notifications"
            }
            className="relative hidden h-10 w-10 items-center justify-center rounded-full border border-[var(--a-line)] bg-[var(--a-card)] sm:inline-flex"
          >
            <Icon name="notifications" size={20} />
            {pending > 0 && (
              <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[var(--a-primary)]" />
            )}
          </Link>
          <span className="hidden items-center gap-2 rounded-lg border border-[var(--a-line)] bg-[var(--a-card)] py-1.5 pl-2 pr-3 sm:flex">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--a-elev)]">
              <Icon name="person" size={18} />
            </span>
            <span className="leading-tight">
              <span className="block text-xs font-bold">Admin</span>
              <span className="block text-[11px] text-[var(--a-muted)]">
                Store owner
              </span>
            </span>
          </span>
        </header>
        <main className="mx-auto w-full max-w-[1400px] flex-1 p-4 sm:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
