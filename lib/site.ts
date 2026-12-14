import siteJson from "@/content/site.json";
import type { ParcelClass, ShippingClass } from "./types";
import { basePath } from "./base";

// Site-wide settings live in content/site.json. This file only adds types.
// Nothing here is secret, so it is safe to import from client components.

export type ShippingRate = { first: number; additional: number };

export type ShippingZone = {
  id: string;
  name: string;
  /** ISO country codes, or ["*"] for "everywhere else". */
  countries: string[];
  /** Order subtotal (in dollars) above which shipping is free. null = never. */
  freeOver: number | null;
  rates: Record<ParcelClass, ShippingRate>;
};

export type SiteLink = { label: string; href: string };

export type SiteConfig = {
  name: string;
  tagline: string;
  description: string;
  email: string;
  location: string;
  homeProvince: string;
  currency: string;
  orderPrefix: string;
  announcements: string[];
  social: Record<string, string>;
  hero: {
    eyebrow: string;
    heading: string;
    text: string;
    image: string;
    primaryLink: SiteLink;
    secondaryLink: SiteLink;
  };
  values: { title: string; text: string }[];
  story: { heading: string; paragraphs: string[]; image: string };
  process: { title: string; text: string }[];
  /** Slugs of the collections that get their own row on the home page, in order. */
  spotlightCollections: string[];
  customOrders: { heading: string; text: string };
  payments: {
    /** The names listed under "We accept" in the footer. Display only. */
    accepted: string[];
    etransfer: { enabled: boolean; email: string; holdDays: number; note: string };
  };
  shipping: {
    pickup: { enabled: boolean; label: string; note: string };
    classes: Record<ShippingClass, string>;
    zones: ShippingZone[];
    excludedCountries: string[];
  };
  tax: {
    enabled: boolean;
    label: string;
    taxShipping: boolean;
    ratesByProvince: Record<string, number>;
  };
};

export const site = siteJson as SiteConfig;

/** The parcel sizes, smallest first. Downloads ("digital") are not parcels. */
export const SHIPPING_CLASSES: ParcelClass[] = ["small", "medium", "oversized"];

/** Absolute site URL for SEO tags and emails. Falls back to Vercel's own domain. */
export function siteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL;
  if (explicit) return explicit.replace(/\/+$/, "");
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (vercel) return `https://${vercel}${basePath}`;
  return `http://localhost:3000${basePath}`;
}
