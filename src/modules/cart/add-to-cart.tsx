"use client";

import Link from "next/link";
import { useState } from "react";
import { addLine } from "./cart";
import { useCart } from "./use-cart";

export interface VariantChoice {
  id: string;
  label: string;
  price: string;
  available: boolean;
}

export function AddToCart({ variants }: { variants: VariantChoice[] }) {
  const { cart, set } = useCart();
  const firstAvailable = variants.find((v) => v.available)?.id ?? "";
  const [variantId, setVariantId] = useState(firstAvailable);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);

  if (!firstAvailable)
    return (
      <p className="rounded bg-neutral-50 p-3 text-sm text-red-600">
        This product is out of stock.
      </p>
    );

  return (
    <div className="space-y-3">
      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">Choose an option</legend>
        {variants.map((v) => (
          <label
            key={v.id}
            className={`flex items-center justify-between rounded border p-2 text-sm ${v.available ? "cursor-pointer" : "opacity-50"}`}
          >
            <span className="flex items-center gap-2">
              <input
                type="radio"
                name="variant"
                value={v.id}
                disabled={!v.available}
                checked={variantId === v.id}
                onChange={() => {
                  setVariantId(v.id);
                  setAdded(false);
                }}
              />
              {v.label}
            </span>
            <span>{v.available ? v.price : "Out of stock"}</span>
          </label>
        ))}
      </fieldset>
      <div className="flex items-center gap-3">
        <label className="text-sm">
          Quantity
          <select
            value={qty}
            onChange={(e) => setQty(Number(e.target.value))}
            className="ml-2 rounded border border-neutral-300 px-2 py-1"
          >
            {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </label>
        <button
          type="button"
          className="rounded bg-black px-4 py-2 text-white"
          onClick={() => {
            set(addLine(cart, variantId, qty));
            setAdded(true);
          }}
        >
          Add to cart
        </button>
      </div>
      {added && (
        <p role="status" className="text-sm text-green-700">
          Added to your cart.{" "}
          <Link href="/cart" className="underline">
            View cart
          </Link>
        </p>
      )}
    </div>
  );
}
