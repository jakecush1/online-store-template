// Shared types. Products, collections and site settings are loaded from /content.

/** Parcel sizes that are charged shipping. */
export type ParcelClass = "small" | "medium" | "oversized";
/** "digital" is for downloads: nothing is shipped and no shipping is charged. */
export type ShippingClass = ParcelClass | "digital";

export type ProductOptionValue = {
  label: string;
  /** Amount in cents added to the base price when this value is chosen. */
  add: number;
  /** Photos shown when this value is chosen, e.g. one set per print edition. Empty = use the product's. */
  images: string[];
};

export type ProductOption = {
  name: string;
  values: ProductOptionValue[];
};

export type Product = {
  slug: string;
  name: string;
  collection: string;
  /** Optional sub-section inside the collection, e.g. "Music". */
  category: string | null;
  /** Base price in cents. */
  price: number;
  /** Optional "was" price in cents, shown struck through. */
  compareAtPrice: number | null;
  summary: string;
  description: string[];
  details: string[];
  care: string | null;
  images: string[];
  options: ProductOption[];
  leadTime: string;
  /** null = no limit (made to order, or always available). A number = units available right now. */
  stock: number | null;
  /** True for stock goods that are not made to order, such as albums and books. */
  readyToShip: boolean;
  shipping: ShippingClass;
  featured: boolean;
  /** Shown in the shop but ordered by enquiry instead of checkout. */
  quoteOnly: boolean;
  /** Something to look at or watch, with no price and no Add to cart (e.g. a music video). */
  notForSale: boolean;
  /** A YouTube or Vimeo player address, ready to embed. null = no video. */
  video: string | null;
  badge: string | null;
};

export type Collection = {
  slug: string;
  name: string;
  tagline: string;
  description: string;
  image: string;
};

/** What the browser sends for each cart line. Prices are never trusted from the client. */
export type CartItemInput = {
  slug: string;
  options: Record<string, string>;
  qty: number;
};

export type Destination = {
  pickup: boolean;
  /** ISO 3166-1 alpha-2 country code. */
  country: string;
  /** Province or state code where we know it (required for Canada). */
  province: string;
};

export type QuoteLine = {
  slug: string;
  name: string;
  /** e.g. "Roof: Copper cap / Size: Large". Empty when the product has no options. */
  variant: string;
  image: string;
  qty: number;
  unitPrice: number;
  total: number;
  leadTime: string;
};

export type Quote = {
  currency: string;
  lines: QuoteLine[];
  subtotal: number;
  shipping: { amount: number; label: string };
  tax: { amount: number; label: string };
  total: number;
  /** True when every item is a download, so there is nothing to ship. */
  digitalOnly: boolean;
};

export type Address = {
  line1: string;
  line2: string;
  city: string;
  province: string;
  postalCode: string;
  country: string;
};

export type PaymentMethod = "card" | "paypal" | "etransfer";

export const METHOD_LABELS: Record<PaymentMethod, string> = {
  card: "Card / Apple Pay / Google Pay",
  paypal: "PayPal",
  etransfer: "Interac e-Transfer",
};

export type Order = {
  number: string;
  createdAt: string;
  method: PaymentMethod;
  customer: { name: string; email: string; phone: string };
  /** null when the customer chose local pickup. */
  address: Address | null;
  notes: string;
  quote: Quote;
};

/** The JSON body the checkout form posts to /api/checkout/*. */
export type CheckoutRequest = {
  items: CartItemInput[];
  customer: { name: string; email: string; phone: string };
  /** "digital" is sent when the cart holds only downloads. */
  delivery: "ship" | "pickup" | "digital";
  address: Address;
  notes: string;
  /** Honeypot. Real customers never fill this in. */
  website?: string;
};
