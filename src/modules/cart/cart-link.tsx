"use client";

import Link from "next/link";
import { Changed } from "@/components/fx/changed";
import { Icon } from "@/components/store/icon";
import { countItems } from "./cart";
import { useCart } from "./use-cart";

export function CartLink({ className = "" }: { className?: string }) {
  const { cart } = useCart();
  const n = countItems(cart);
  return (
    <Link
      href="/cart"
      aria-label={`Cart, ${n} items`}
      className={`relative ${className}`}
    >
      <Icon name="shopping_bag" />
      {n > 0 && (
        <span
          role="status"
          className="absolute -right-1 -top-1 inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-primary px-1.5 font-label text-label-sm tabular-nums text-on-primary"
        >
          <Changed value={n}>{n}</Changed>
        </span>
      )}
    </Link>
  );
}
