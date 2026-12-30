"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

/** One place that defines every keyboard shortcut, so the hints on screen can never drift from it. */
export const GO_KEYS: Record<string, { href: string; label: string }> = {
  d: { href: "/admin", label: "Dashboard" },
  o: { href: "/admin/orders", label: "Orders" },
  p: { href: "/admin/products", label: "Products" },
  c: { href: "/admin/categories", label: "Categories" },
  i: { href: "/admin/inventory", label: "Inventory" },
  u: { href: "/admin/customers", label: "Customers" },
  s: { href: "/admin/suppliers", label: "Suppliers" },
  x: { href: "/admin/discounts", label: "Discounts & Coupons" },
  r: { href: "/admin/reviews", label: "Reviews" },
  a: { href: "/admin/analytics", label: "Analytics & Reports" },
  t: { href: "/admin/content", label: "Content Management" },
  e: { href: "/admin/settings", label: "Settings" },
};

export const keyFor = (href: string) =>
  Object.entries(GO_KEYS).find(([, v]) => v.href === href)?.[0];

const typing = (t: EventTarget | null) =>
  t instanceof HTMLElement &&
  (t.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName));

export function Shortcuts() {
  const router = useRouter();
  const [help, setHelp] = useState(false);
  const pending = useRef<ReturnType<typeof setTimeout> | null>(null);
  const armed = useRef(false);

  useEffect(() => {
    const disarm = () => {
      armed.current = false;
      if (pending.current) clearTimeout(pending.current);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "Escape") return setHelp(false);
      if (typing(e.target)) return;
      if (e.key === "?") {
        e.preventDefault();
        return setHelp((h) => !h);
      }
      if (e.key === "/") {
        const box = document.querySelector<HTMLInputElement>(
          'form[action="/admin/orders"] input[name="q"]',
        );
        if (box) {
          e.preventDefault();
          box.focus();
        }
        return;
      }
      if (armed.current) {
        const dest = GO_KEYS[e.key.toLowerCase()];
        disarm();
        if (dest) {
          e.preventDefault();
          router.push(dest.href);
        }
        return;
      }
      if (e.key.toLowerCase() === "g") {
        armed.current = true;
        pending.current = setTimeout(disarm, 1500);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      disarm();
    };
  }, [router]);

  if (!help) return null;
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Keyboard shortcuts"
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 p-4"
      onClick={() => setHelp(false)}
    >
      <div
        className="fx-menu max-h-[80vh] w-full max-w-md overflow-y-auto rounded-xl border border-[var(--a-line)] bg-[var(--a-card)] p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="mb-3 text-lg font-bold">Keyboard shortcuts</h2>
        <dl className="space-y-1.5 text-sm">
          <Row k="/" label="Search orders" />
          <Row k="?" label="Show or hide this list" />
          <Row k="Esc" label="Close" />
          {Object.entries(GO_KEYS).map(([k, v]) => (
            <Row
              key={k}
              k={`G then ${k.toUpperCase()}`}
              label={`Go to ${v.label}`}
            />
          ))}
        </dl>
        <button
          type="button"
          autoFocus
          onClick={() => setHelp(false)}
          className="mt-4 rounded bg-[var(--a-primary)] px-4 py-2 text-sm font-bold text-white"
        >
          Close
        </button>
      </div>
    </div>
  );
}

function Row({ k, label }: { k: string; label: string }) {
  return (
    <div className="flex justify-between gap-3">
      <dd>{label}</dd>
      <dt>
        <kbd className="rounded border border-[var(--a-line)] bg-[var(--a-elev)] px-1.5 py-0.5 font-mono text-xs">
          {k}
        </kbd>
      </dt>
    </div>
  );
}
