import { site } from "./site";

const formatter = new Intl.NumberFormat("en-CA", {
  style: "currency",
  currency: site.currency,
});

/** Format an amount in cents, e.g. 6800 -> "$68.00". */
export function formatMoney(cents: number): string {
  return formatter.format(cents / 100);
}

/** Convert a dollar amount from the content files (e.g. 48.5) to cents. */
export function toCents(dollars: number): number {
  return Math.round(dollars * 100);
}

/** "12.50" style string for payment APIs that want decimal amounts. */
export function toDecimalString(cents: number): string {
  return (cents / 100).toFixed(2);
}
