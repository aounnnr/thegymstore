"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { LiquidHeart, useWishlist } from "@/components/fx/liquid-heart";
import { formatPkr } from "@/modules/catalog/helpers";
import { savedItemsAction, type SavedItem } from "./actions";

export function WishlistView() {
  const slugs = useWishlist();
  const key = slugs.join(",");
  const [items, setItems] = useState<SavedItem[] | null>(null);
  useEffect(() => {
    let live = true;
    savedItemsAction(key ? key.split(",") : []).then((r) => {
      if (live) setItems(r);
    });
    return () => {
      live = false;
    };
  }, [key]);
  if (items === null)
    return (
      <div
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
        aria-busy="true"
      >
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="skeleton aspect-square" />
        ))}
      </div>
    );
  const shown = items.filter((i) => slugs.includes(i.slug));
  if (shown.length === 0)
    return (
      <p>
        You have not saved anything yet. Tap the heart on a product to keep it
        here.{" "}
        <Link href="/products" className="underline">
          Browse products
        </Link>
      </p>
    );
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {shown.map((p) => (
        <li
          key={p.slug}
          className="relative overflow-hidden rounded-md border border-outline-variant bg-surface-container"
        >
          <Link href={`/products/${p.slug}`} className="block">
            {p.image && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={p.image.url}
                alt={p.image.alt ?? p.title}
                className="aspect-square w-full object-cover"
              />
            )}
            <div className="p-4">
              <div className="font-title text-title-md">{p.title}</div>
              <div className="font-mono text-mono-md">
                {p.price === null ? "Out of stock" : formatPkr(p.price)}
              </div>
            </div>
          </Link>
          <LiquidHeart
            slug={p.slug}
            title={p.title}
            className="absolute right-3 top-3"
          />
        </li>
      ))}
    </ul>
  );
}
