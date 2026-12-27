"use client";

import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/components/store/icon";
import { addLine } from "./cart";
import { useCart } from "./use-cart";

const cls =
  "flex flex-1 items-center justify-center gap-2 rounded bg-primary px-4 py-2.5 font-label text-label-md uppercase tracking-wider text-on-primary transition-transform duration-state-change hover:bg-athletic-red-hover active:scale-95";

/** One purchasable variant: add straight to the cart. Otherwise send the customer to pick options. */
export function QuickAdd({
  variantId,
  slug,
  soldOut,
}: {
  variantId: string | null;
  slug: string;
  soldOut: boolean;
}) {
  const { cart, set } = useCart();
  const [done, setDone] = useState(false);
  if (soldOut)
    return (
      <span className="flex flex-1 items-center justify-center rounded border border-outline-variant bg-surface px-4 py-2.5 font-label text-label-md uppercase tracking-wider text-on-surface-variant">
        Out of stock
      </span>
    );
  if (!variantId)
    return (
      <Link href={`/products/${slug}`} className={cls}>
        <Icon name="tune" size={18} />
        Choose options
      </Link>
    );
  return (
    <button
      type="button"
      className={cls}
      onClick={() => {
        set(addLine(cart, variantId, 1));
        setDone(true);
        setTimeout(() => setDone(false), 1800);
      }}
    >
      <Icon name={done ? "check" : "shopping_bag"} size={18} />
      {done ? "Added" : "Add to Cart"}
    </button>
  );
}
