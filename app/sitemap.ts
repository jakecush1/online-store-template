import type { MetadataRoute } from "next";
import { collections, products } from "@/lib/catalog";
import { siteUrl } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl();
  const pages = ["", "/shop", "/about", "/custom-orders", "/shipping", "/contact", "/policies"];
  return [
    ...pages.map((path) => ({ url: `${base}${path}` })),
    ...collections.map((collection) => ({ url: `${base}/collections/${collection.slug}` })),
    ...products.map((product) => ({ url: `${base}/products/${product.slug}` })),
  ];
}
