"use client";

import Link from "next/link";
import { countItems } from "./cart";
import { useCart } from "./use-cart";

export function CartLink() {
  const { cart } = useCart();
  const n = countItems(cart);
  return (
    <Link href="/cart" aria-label={`Cart, ${n} items`}>
      Cart{n > 0 ? ` (${n})` : ""}
    </Link>
  );
}
