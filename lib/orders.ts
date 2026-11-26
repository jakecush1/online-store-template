import "server-only";
import { randomInt } from "node:crypto";
import { isCountry, subdivisions } from "./countries";
import { CheckoutError, parseCartItems, priceCart } from "./pricing";
import { site } from "./site";
import type { Address, Order, PaymentMethod } from "./types";

// Turns the checkout form into a validated, fully priced Order.
// There is no database: the order travels with the payment (Stripe metadata,
// a sealed PayPal return link) and is delivered to you by email.

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Read a single-line text field: trimmed, control characters removed, length capped. */
function line(source: unknown, key: string, max: number): string {
  const value = isObject(source) ? source[key] : undefined;
  if (typeof value !== "string") return "";
  return value.replace(/[\u0000-\u001f\u007f]+/g, " ").trim().slice(0, max);
}

function newOrderNumber(): string {
  const now = new Date();
  const date = [now.getUTCFullYear() % 100, now.getUTCMonth() + 1, now.getUTCDate()]
    .map((part) => String(part).padStart(2, "0"))
    .join("");
  // No 0/O or 1/I, so the code is easy to read back over the phone.
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 4; i += 1) code += alphabet[randomInt(alphabet.length)];
  return `${site.orderPrefix}-${date}-${code}`;
}

function parseAddress(source: unknown): Address {
  const address: Address = {
    line1: line(source, "line1", 100),
    line2: line(source, "line2", 100),
    city: line(source, "city", 80),
    province: line(source, "province", 80),
    postalCode: line(source, "postalCode", 20).toUpperCase(),
    country: line(source, "country", 2).toUpperCase(),
  };

  if (!isCountry(address.country)) throw new CheckoutError("Please choose a country.");
  if (!address.line1) throw new CheckoutError("Please enter your street address.");
  if (!address.city) throw new CheckoutError("Please enter your city or town.");

  const regions = subdivisions(address.country);
  if (regions) {
    // Canada and the United States need a real province/state and a postal code.
    if (!regions.some((region) => region.code === address.province)) {
      throw new CheckoutError(
        address.country === "CA" ? "Please choose a province." : "Please choose a state.",
      );
    }
    if (!address.postalCode) {
      throw new CheckoutError(
        address.country === "CA" ? "Please enter your postal code." : "Please enter your ZIP code.",
      );
    }
  }
  return address;
}

export function buildOrder(method: PaymentMethod, body: unknown): Order {
  if (!isObject(body)) throw new CheckoutError("We could not read your order. Please try again.");

  // Honeypot: the "website" field is hidden from people, so only bots fill it in.
  if (typeof body.website === "string" && body.website.trim() !== "") {
    throw new CheckoutError("We could not place your order. Please email us instead.");
  }

  const customer = {
    name: line(body.customer, "name", 100),
    email: line(body.customer, "email", 254).toLowerCase(),
    phone: line(body.customer, "phone", 30),
  };
  if (customer.name.length < 2) throw new CheckoutError("Please enter your name.");
  if (!EMAIL.test(customer.email)) throw new CheckoutError("Please enter a valid email address.");

  // "digital" is what the form sends when the cart holds only downloads.
  const delivery = body.delivery === "pickup" || body.delivery === "digital" ? body.delivery : "ship";
  let address = delivery === "ship" ? parseAddress(body.address) : null;

  const notes =
    typeof body.notes === "string"
      ? body.notes.replace(/[\u0000-\u0008\u000b-\u001f\u007f]+/g, " ").trim().slice(0, 500)
      : "";

  const quote = priceCart(parseCartItems(body.items), {
    pickup: delivery === "pickup",
    // Downloads still need a country and province when sales tax is switched on.
    country: address?.country ?? line(body.address, "country", 2).toUpperCase(),
    province: address?.province ?? line(body.address, "province", 80),
  });
  if (delivery === "digital" && !quote.digitalOnly) {
    throw new CheckoutError("Please enter a shipping address for the items that ship.");
  }
  // A cart of downloads has nothing to ship, whatever the form said.
  if (quote.digitalOnly) address = null;

  return {
    number: newOrderNumber(),
    createdAt: new Date().toISOString(),
    method,
    customer,
    address,
    notes,
    quote,
  };
}
