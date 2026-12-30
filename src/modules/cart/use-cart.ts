"use client";

import { useCallback, useSyncExternalStore } from "react";
import { CART_KEY, parseCart, type CartLine } from "./cart";

const listeners = new Set<() => void>();
let cachedRaw: string | null | undefined;
let cachedCart: CartLine[] = [];
const EMPTY: CartLine[] = [];

let memory: string | null = null; // used when the browser blocks storage

function read(): string | null {
  try {
    return window.localStorage.getItem(CART_KEY) ?? memory;
  } catch {
    return memory;
  }
}
function snapshot(): CartLine[] {
  const raw = read();
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedCart = parseCart(raw);
  }
  return cachedCart;
}
function subscribe(cb: () => void) {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key === CART_KEY) cb();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

export function writeCart(cart: CartLine[]) {
  const raw = JSON.stringify(cart);
  memory = raw;
  try {
    window.localStorage.setItem(CART_KEY, raw);
  } catch {
    /* storage blocked: the cart lives in memory for this visit */
  }
  listeners.forEach((l) => l());
}

export function useCart() {
  const cart = useSyncExternalStore(subscribe, snapshot, () => EMPTY);
  const set = useCallback((next: CartLine[]) => writeCart(next), []);
  return { cart, set };
}
