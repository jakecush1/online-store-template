"use client";

import { useState } from "react";
import { cart, cartLineId } from "@/lib/cart-store";
import { formatMoney } from "@/lib/money";
import type { Product } from "@/lib/types";
import { useProductSelection } from "./ProductSelection";
import { QuantityStepper } from "./QuantityStepper";

type Props = {
  product: Pick<Product, "slug" | "name" | "price" | "compareAtPrice" | "options" | "stock" | "quoteOnly">;
  email: string;
};

export function AddToCart({ product, email }: Props) {
  const { selected, choose, images } = useProductSelection();
  const [qty, setQty] = useState(1);

  const unitPrice = product.options.reduce((sum, option) => {
    const value = option.values.find((candidate) => candidate.label === selected[option.name]);
    return sum + (value?.add ?? 0);
  }, product.price);

  const soldOut = product.stock !== null && product.stock <= 0;
  const maxQty = product.stock ?? 99;
  const variant = product.options.map((option) => `${option.name}: ${selected[option.name]}`).join(" / ");

  function addToCart() {
    cart.add(
      {
        id: cartLineId(product.slug, selected),
        slug: product.slug,
        name: product.name,
        image: images[0],
        variant,
        options: selected,
        unitPrice,
        maxQty: product.stock,
      },
      qty,
    );
  }

  return (
    <div>
      <p className="text-2xl tabular-nums" aria-live="polite">
        {product.quoteOnly && <span className="text-muted">From </span>}
        {formatMoney(unitPrice)}
        {product.compareAtPrice && !product.quoteOnly && (
          <s className="ml-3 text-lg text-muted">{formatMoney(product.compareAtPrice)}</s>
        )}
      </p>

      {product.quoteOnly ? (
        <div className="mt-8">
          <a
            href={`mailto:${email}?subject=${encodeURIComponent(`Quote request: ${product.name}`)}`}
            className="btn btn-primary w-full sm:w-auto"
          >
            Request a quote
          </a>
          <p className="mt-3 text-sm text-muted">
            This piece is made to your specifications, so we price it with you first. Email {email} with what you
            have in mind and we will reply with a quote and a timeline.
          </p>
        </div>
      ) : (
        <>
          {product.options.map((option) => (
            <fieldset key={option.name} className="mt-7">
              <legend className="label">
                {option.name}: <span className="text-muted">{selected[option.name]}</span>
              </legend>
              <div className="mt-3 flex flex-wrap gap-2">
                {option.values.map((value) => {
                  const checked = selected[option.name] === value.label;
                  return (
                    <label
                      key={value.label}
                      className={`inline-flex min-h-11 items-center border px-4 py-2 text-sm transition has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-spruce ${
                        checked ? "border-ink bg-ink text-paper" : "border-line bg-white hover:border-ink"
                      }`}
                    >
                      <input
                        type="radio"
                        name={`option-${option.name}`}
                        value={value.label}
                        checked={checked}
                        onChange={() => choose(option.name, value.label)}
                        className="sr-only"
                      />
                      {value.label}
                      {value.add !== 0 && (
                        <span className={`ml-2 tabular-nums ${checked ? "text-paper/70" : "text-muted"}`}>
                          +{formatMoney(value.add)}
                        </span>
                      )}
                    </label>
                  );
                })}
              </div>
            </fieldset>
          ))}

          <div className="mt-8 flex flex-wrap gap-3">
            {!soldOut && (
              <QuantityStepper value={qty} max={maxQty} onChange={setQty} label="Quantity" />
            )}
            <button type="button" onClick={addToCart} disabled={soldOut} className="btn btn-primary flex-1">
              {soldOut ? "Sold out" : `Add to cart · ${formatMoney(unitPrice * qty)}`}
            </button>
          </div>

          {!soldOut && product.stock !== null && product.stock <= 5 && (
            <p className="mt-3 text-sm font-medium text-clay">Only {product.stock} left.</p>
          )}
          {soldOut && (
            <p className="mt-3 text-sm text-muted">
              Want to know when it is back?{" "}
              <a
                href={`mailto:${email}?subject=${encodeURIComponent(`Let me know: ${product.name}`)}`}
                className="link"
              >
                Email us
              </a>{" "}
              and we will tell you.
            </p>
          )}
        </>
      )}
    </div>
  );
}
