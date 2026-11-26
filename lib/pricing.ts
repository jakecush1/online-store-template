import "server-only";
import { getProduct } from "./catalog";
import { countryName, isCountry, subdivisions } from "./countries";
import { toCents } from "./money";
import { site, type ShippingZone } from "./site";
import type { CartItemInput, Destination, ParcelClass, Quote, QuoteLine, ShippingClass } from "./types";

// The single place where an order's price is worked out. The browser only sends
// product slugs, chosen options and quantities; every amount is recalculated
// here from the content files, so a tampered request cannot change a price.

/** An error whose message is safe and useful to show to the customer. */
export class CheckoutError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CheckoutError";
  }
}

const MAX_LINES = 40;
const MAX_QTY = 99;
const CLASS_RANK: Record<ParcelClass, number> = { small: 0, medium: 1, oversized: 2 };
const DIGITAL_LABEL = "Delivery by email";

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Check the shape of the cart the browser sent. */
export function parseCartItems(input: unknown): CartItemInput[] {
  if (!Array.isArray(input) || input.length === 0) {
    throw new CheckoutError("Your cart is empty.");
  }
  if (input.length > MAX_LINES) {
    throw new CheckoutError("That is a big order. Please email us so we can put it together for you.");
  }
  return input.map((raw) => {
    if (!isObject(raw) || typeof raw.slug !== "string") {
      throw new CheckoutError("Something in your cart could not be read. Please remove it and add it again.");
    }
    const qty = Number(raw.qty);
    if (!Number.isInteger(qty) || qty < 1 || qty > MAX_QTY) {
      throw new CheckoutError(`Quantities must be between 1 and ${MAX_QTY}.`);
    }
    const options: Record<string, string> = {};
    if (isObject(raw.options)) {
      for (const [name, value] of Object.entries(raw.options)) {
        if (typeof value === "string") options[name] = value;
      }
    }
    return { slug: raw.slug, options, qty };
  });
}

export function parseDestination(input: unknown): Destination {
  if (!isObject(input)) throw new CheckoutError("Please choose where your order is going.");
  return {
    pickup: input.pickup === true,
    country: typeof input.country === "string" ? input.country.toUpperCase() : "",
    province: typeof input.province === "string" ? input.province.trim() : "",
  };
}

function zoneFor(country: string): ShippingZone | undefined {
  return (
    site.shipping.zones.find((zone) => zone.countries.includes(country)) ??
    site.shipping.zones.find((zone) => zone.countries.includes("*"))
  );
}

function priceLines(items: CartItemInput[]): { lines: QuoteLine[]; classes: ShippingClass[] } {
  const lines: QuoteLine[] = [];
  const classes: ShippingClass[] = [];
  const qtyBySlug = new Map<string, number>();

  for (const item of items) {
    const product = getProduct(item.slug);
    if (!product) {
      throw new CheckoutError(
        "Something in your cart is no longer available. Please remove it and try again.",
      );
    }
    if (product.quoteOnly) {
      throw new CheckoutError(`${product.name} is made by quote. Please contact us to order it.`);
    }
    if (product.notForSale) {
      throw new CheckoutError(`${product.name} is not for sale. Please remove it from your cart.`);
    }

    let unitPrice = product.price;
    let image = product.images[0];
    let hasOwnImage = false;
    const chosen: string[] = [];
    for (const option of product.options) {
      const value = option.values.find((candidate) => candidate.label === item.options[option.name]);
      if (!value) {
        throw new CheckoutError(
          `The options for ${product.name} have changed. Please remove it from your cart and add it again.`,
        );
      }
      unitPrice += value.add;
      chosen.push(`${option.name}: ${value.label}`);
      if (!hasOwnImage && value.images.length > 0) {
        image = value.images[0];
        hasOwnImage = true;
      }
    }

    const totalQty = (qtyBySlug.get(product.slug) ?? 0) + item.qty;
    qtyBySlug.set(product.slug, totalQty);
    if (product.stock !== null && totalQty > product.stock) {
      throw new CheckoutError(
        product.stock <= 0
          ? `${product.name} has sold out. Please remove it from your cart.`
          : `Only ${product.stock} of ${product.name} left. Please lower the quantity.`,
      );
    }

    lines.push({
      slug: product.slug,
      name: product.name,
      variant: chosen.join(" / "),
      image,
      qty: item.qty,
      unitPrice,
      total: unitPrice * item.qty,
      leadTime: product.leadTime,
    });
    for (let unit = 0; unit < item.qty; unit += 1) classes.push(product.shipping);
  }

  return { lines, classes };
}

/**
 * Shipping is charged once per order: the largest item pays its "first" rate
 * and every other item pays its own "additional" rate. Orders over a zone's
 * "freeOver" amount ship free, unless they include oversized (freight) items.
 */
function priceShipping(classes: ShippingClass[], subtotal: number, destination: Destination) {
  // Downloads are not parcels. A cart with nothing else has nothing to ship.
  const parcels = classes.filter((shippingClass): shippingClass is ParcelClass => shippingClass !== "digital");
  if (parcels.length === 0) return { amount: 0, label: DIGITAL_LABEL };

  if (destination.pickup) {
    if (!site.shipping.pickup.enabled) throw new CheckoutError("Local pickup is not available.");
    return { amount: 0, label: site.shipping.pickup.label };
  }

  const { country } = destination;
  if (!isCountry(country)) throw new CheckoutError("Please choose a country.");
  const zone = zoneFor(country);
  if (!zone || site.shipping.excludedCountries.includes(country)) {
    throw new CheckoutError(
      `Sorry, we cannot ship to ${countryName(country)} through the website. Email ${site.email} and we will sort something out.`,
    );
  }

  const hasOversized = parcels.includes("oversized");
  if (zone.freeOver !== null && !hasOversized && subtotal >= toCents(zone.freeOver)) {
    return { amount: 0, label: `Shipping (${zone.name})` };
  }

  const sorted = [...parcels].sort((a, b) => CLASS_RANK[b] - CLASS_RANK[a]);
  let amount = 0;
  sorted.forEach((shippingClass, index) => {
    const rate = zone.rates[shippingClass];
    amount += toCents(index === 0 ? rate.first : rate.additional);
  });
  return { amount, label: `Shipping (${zone.name})` };
}

function priceTax(subtotal: number, shipping: number, destination: Destination) {
  const { tax } = site;
  if (!tax.enabled) return { amount: 0, label: "" };

  let province: string;
  if (destination.pickup) province = site.homeProvince;
  else if (destination.country === "CA") province = destination.province;
  else return { amount: 0, label: "" }; // Exports are not charged Canadian sales tax.

  const rate = tax.ratesByProvince[province];
  if (typeof rate !== "number") throw new CheckoutError("Please choose a province.");

  const taxable = subtotal + (tax.taxShipping ? shipping : 0);
  return { amount: Math.round((taxable * rate) / 100), label: `${tax.label} (${rate}%)` };
}

/** Price a cart for a destination. Throws CheckoutError with a customer-friendly message. */
export function priceCart(items: CartItemInput[], destination: Destination): Quote {
  const { lines, classes } = priceLines(items);
  const subtotal = lines.reduce((sum, line) => sum + line.total, 0);

  if (!destination.pickup && destination.country) {
    const list = subdivisions(destination.country);
    if (list && destination.province && !list.some((region) => region.code === destination.province)) {
      throw new CheckoutError("Please choose a province or state from the list.");
    }
  }

  const shipping = priceShipping(classes, subtotal, destination);
  const tax = priceTax(subtotal, shipping.amount, destination);

  return {
    currency: site.currency,
    lines,
    subtotal,
    shipping,
    tax,
    total: subtotal + shipping.amount + tax.amount,
    digitalOnly: classes.every((shippingClass) => shippingClass === "digital"),
  };
}
