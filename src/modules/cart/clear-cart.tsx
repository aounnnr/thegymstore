"use client";

import { useEffect } from "react";
import { writeCart } from "./use-cart";

export function ClearCart() {
  useEffect(() => writeCart([]), []);
  return null;
}
