"use client";

import { MinusIcon, PlusIcon } from "./Icons";

type Props = {
  value: number;
  max: number;
  onChange: (value: number) => void;
  label: string;
  size?: "sm" | "md";
};

export function QuantityStepper({ value, max, onChange, label, size = "md" }: Props) {
  const box = size === "sm" ? "size-9" : "size-12";
  return (
    <div className="inline-flex items-center border border-line bg-white" role="group" aria-label={label}>
      <button
        type="button"
        onClick={() => onChange(value - 1)}
        disabled={value <= 1}
        aria-label="Decrease quantity"
        className={`${box} inline-flex items-center justify-center disabled:opacity-30`}
      >
        <MinusIcon className="size-4" />
      </button>
      <span className="min-w-8 text-center text-sm font-medium tabular-nums" aria-live="polite">
        {value}
      </span>
      <button
        type="button"
        onClick={() => onChange(value + 1)}
        disabled={value >= max}
        aria-label="Increase quantity"
        className={`${box} inline-flex items-center justify-center disabled:opacity-30`}
      >
        <PlusIcon className="size-4" />
      </button>
    </div>
  );
}
