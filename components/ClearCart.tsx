"use client";

import { useEffect } from "react";
import { cart } from "@/lib/cart-store";

/** Empties the cart once an order has gone through. Renders nothing. */
export function ClearCart() {
  useEffect(() => {
    cart.clear();
  }, []);
  return null;
}
