"use client";

import Image from "next/image";
import Link from "next/link";
import { cart, useCart } from "@/lib/cart-store";
import { formatMoney } from "@/lib/money";
import { Drawer } from "./Drawer";
import { CloseIcon } from "./Icons";
import { QuantityStepper } from "./QuantityStepper";
import { withBase } from "@/lib/base";

export function CartDrawer() {
  const { lines, open, count, subtotal } = useCart();

  return (
    <Drawer open={open} onClose={cart.close} side="right" label="Shopping cart">
      <div className="flex items-center justify-between border-b border-line px-5 py-4">
        <h2 className="text-2xl">Your cart{count > 0 ? ` (${count})` : ""}</h2>
        <button
          type="button"
          onClick={cart.close}
          aria-label="Close cart"
          className="-mr-2 inline-flex size-11 items-center justify-center hover:text-spruce"
        >
          <CloseIcon />
        </button>
      </div>

      {lines.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-6 px-5 text-center">
          <p className="text-muted">Your cart is empty.</p>
          <Link href="/shop" onClick={cart.close} className="btn btn-primary">
            Browse the shop
          </Link>
        </div>
      ) : (
        <>
          <ul className="flex-1 divide-y divide-line overflow-y-auto px-5">
            {lines.map((line) => (
              <li key={line.id} className="flex gap-4 py-5">
                <Link
                  href={`/products/${line.slug}`}
                  onClick={cart.close}
                  className="relative size-20 shrink-0 overflow-hidden bg-sand"
                >
                  <Image src={withBase(line.image)} alt="" fill sizes="80px" className="object-cover" />
                </Link>
                <div className="min-w-0 flex-1">
                  <div className="flex justify-between gap-3">
                    <Link href={`/products/${line.slug}`} onClick={cart.close} className="font-medium hover:text-spruce">
                      {line.name}
                    </Link>
                    <p className="whitespace-nowrap tabular-nums">{formatMoney(line.unitPrice * line.qty)}</p>
                  </div>
                  {line.variant && <p className="mt-0.5 text-sm text-muted">{line.variant}</p>}
                  <div className="mt-3 flex items-center justify-between">
                    <QuantityStepper
                      size="sm"
                      value={line.qty}
                      max={line.maxQty ?? 99}
                      onChange={(qty) => cart.setQty(line.id, qty)}
                      label={`Quantity of ${line.name}`}
                    />
                    <button
                      type="button"
                      onClick={() => cart.remove(line.id)}
                      className="link py-2 text-sm text-muted"
                      aria-label={`Remove ${line.name} from cart`}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>

          <div className="border-t border-line px-5 py-5">
            <div className="flex justify-between text-lg">
              <span>Subtotal</span>
              <span className="tabular-nums">{formatMoney(subtotal)}</span>
            </div>
            <p className="mt-1 text-sm text-muted">Shipping is calculated at checkout.</p>
            <Link href="/checkout" onClick={cart.close} className="btn btn-primary mt-4 w-full">
              Checkout
            </Link>
            <button type="button" onClick={cart.close} className="link mt-3 block w-full py-2 text-center text-sm">
              Keep shopping
            </button>
          </div>
        </>
      )}
    </Drawer>
  );
}
