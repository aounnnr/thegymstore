"use client";

import Link from "next/link";
import { countItems } from "./cart";
import { useCart } from "./use-cart";

export function CartLink() {
  const { cart } = useCart();
  const n = countItems(cart);
  return (
    <Link
      href="/cart"
      aria-label={`Cart, ${n} items`}
      className="relative inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--line)] bg-[var(--soft)] text-white transition hover:border-[var(--brand)] hover:text-[var(--brand)]"
    >
      <svg
        viewBox="0 0 24 24"
        className="h-5 w-5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M6 7h12l1 13H5L6 7z" />
        <path d="M9 7a3 3 0 0 1 6 0" />
      </svg>
      {n > 0 && (
        <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--brand)] px-1 text-xs font-semibold text-white">
          {n}
        </span>
      )}
    </Link>
  );
}
