"use client";

import { useCallback, useSyncExternalStore } from "react";
import { CART_KEY, parseCart, type CartLine } from "./cart";

const listeners = new Set<() => void>();
let cachedRaw: string | null | undefined;
let cachedCart: CartLine[] = [];
const EMPTY: CartLine[] = [];

function read(): string | null {
  try {
    return window.localStorage.getItem(CART_KEY);
  } catch {
    return null;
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
  try {
    window.localStorage.setItem(CART_KEY, JSON.stringify(cart));
  } catch {
    /* storage blocked: cart stays empty */
  }
  listeners.forEach((l) => l());
}

export function useCart() {
  const cart = useSyncExternalStore(subscribe, snapshot, () => EMPTY);
  const set = useCallback((next: CartLine[]) => writeCart(next), []);
  return { cart, set };
}
