"use client";

import { useEffect } from "react";
import { writeCart } from "./use-cart";

/** After an order: empty the cart and forget the saved form details (Back can't re-send an order). */
export function ClearCart() {
  useEffect(() => {
    writeCart([]);
    try {
      window.sessionStorage.removeItem("checkout.draft.v1");
    } catch {
      /* storage blocked */
    }
  }, []);
  return null;
}
