"use client";

import { cart, useCart } from "@/lib/cart-store";
import { BagIcon } from "./Icons";

export function CartButton() {
  const { count } = useCart();
  return (
    <button
      type="button"
      onClick={cart.open}
      aria-label={count === 0 ? "Open cart, empty" : `Open cart, ${count} ${count === 1 ? "item" : "items"}`}
      className="relative -mr-2 inline-flex size-11 items-center justify-center hover:text-spruce"
    >
      <BagIcon className="size-6" />
      {count > 0 && (
        <span className="absolute right-0 top-1 inline-flex min-w-5 items-center justify-center rounded-full bg-spruce px-1 text-[0.6875rem] font-semibold leading-5 text-paper">
          {count}
        </span>
      )}
    </button>
  );
}
