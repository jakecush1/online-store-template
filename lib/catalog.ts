import "server-only";
import collectionsJson from "@/content/collections.json";
import productsJson from "@/content/products.json";
import { toCents } from "./money";
import type { Collection, Product, ProductOption, ShippingClass } from "./types";

// Loads content/products.json and content/collections.json, checks them, and
// converts prices to cents. A mistake in either file stops the build with a
// message that names the product and the field, instead of breaking the site.

class ContentError extends Error {
  constructor(file: string, where: string, problem: string) {
    super(`\n\ncontent/${file} -> ${where}: ${problem}\n`);
    this.name = "ContentError";
  }
}

type Raw = Record<string, unknown>;

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const SHIPPING: ShippingClass[] = ["small", "medium", "oversized", "digital"];

/**
 * Turn an ordinary YouTube or Vimeo link into the address of its embeddable
 * player. Returns null for anything else, so only those two sites can be embedded.
 */
function toEmbedUrl(link: string): string | null {
  let url: URL;
  try {
    url = new URL(link);
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^www\./, "");
  const parts = url.pathname.split("/").filter(Boolean);
  const youtubeId = /^[A-Za-z0-9_-]{6,20}$/;

  if (host === "youtu.be") {
    return youtubeId.test(parts[0] ?? "") ? `https://www.youtube-nocookie.com/embed/${parts[0]}` : null;
  }
  if (host === "youtube.com" || host === "m.youtube.com" || host === "youtube-nocookie.com") {
    const id = url.searchParams.get("v") ?? (["embed", "shorts", "live"].includes(parts[0]) ? parts[1] : "");
    return youtubeId.test(id ?? "") ? `https://www.youtube-nocookie.com/embed/${id}` : null;
  }
  if (host === "vimeo.com" || host === "player.vimeo.com") {
    const id = parts[parts.length - 1] ?? "";
    return /^\d{5,12}$/.test(id) ? `https://player.vimeo.com/video/${id}` : null;
  }
  return null;
}

function isObject(value: unknown): value is Raw {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function loadCollections(): Collection[] {
  const file = "collections.json";
  if (!Array.isArray(collectionsJson)) {
    throw new ContentError(file, "file", "must be a list: [ { ... }, { ... } ]");
  }
  const seen = new Set<string>();
  return (collectionsJson as unknown[]).map((entry, index) => {
    const where = isObject(entry) && typeof entry.slug === "string" ? `"${entry.slug}"` : `item ${index + 1}`;
    if (!isObject(entry)) throw new ContentError(file, where, "must be an object { ... }");
    const text = (key: string) => {
      const value = entry[key];
      if (typeof value !== "string" || !value.trim()) {
        throw new ContentError(file, where, `"${key}" is required and must be text`);
      }
      return value.trim();
    };
    const slug = text("slug");
    if (!SLUG.test(slug)) {
      throw new ContentError(file, where, `"slug" may only use lowercase letters, numbers and dashes`);
    }
    if (seen.has(slug)) throw new ContentError(file, where, "this slug is used twice");
    seen.add(slug);
    return {
      slug,
      name: text("name"),
      tagline: text("tagline"),
      description: text("description"),
      image: text("image"),
    };
  });
}

function loadProducts(collectionSlugs: Set<string>): Product[] {
  const file = "products.json";
  if (!Array.isArray(productsJson)) {
    throw new ContentError(file, "file", "must be a list: [ { ... }, { ... } ]");
  }
  const seen = new Set<string>();

  const loaded = (productsJson as unknown[]).map((entry, index) => {
    const where = isObject(entry) && typeof entry.slug === "string" ? `"${entry.slug}"` : `item ${index + 1}`;
    if (!isObject(entry)) throw new ContentError(file, where, "must be an object { ... }");
    const fail = (problem: string): never => {
      throw new ContentError(file, where, problem);
    };

    const text = (key: string): string => {
      const value = entry[key];
      if (typeof value !== "string" || !value.trim()) return fail(`"${key}" is required and must be text`);
      return value.trim();
    };
    const optionalText = (key: string): string | null => {
      const value = entry[key];
      if (value === undefined || value === null || value === "") return null;
      if (typeof value !== "string") return fail(`"${key}" must be text`);
      return value.trim();
    };
    const dollars = (key: string, value: unknown, allowZero = false): number => {
      if (typeof value !== "number" || !Number.isFinite(value) || value < 0 || (!allowZero && value === 0)) {
        return fail(`"${key}" must be a number${allowZero ? "" : " greater than 0"}, without a $ sign or quotes`);
      }
      return toCents(value);
    };
    const textList = (key: string, required: boolean): string[] => {
      const value = entry[key];
      if (value === undefined || value === null) {
        return required ? fail(`"${key}" is required`) : [];
      }
      // A single string is accepted as a one-item list.
      const list = typeof value === "string" ? [value] : value;
      if (!Array.isArray(list) || list.some((item) => typeof item !== "string")) {
        return fail(`"${key}" must be a list of text, e.g. ["one", "two"]`);
      }
      return (list as string[]).map((item) => item.trim()).filter(Boolean);
    };
    const flag = (key: string): boolean => {
      const value = entry[key];
      if (value === undefined || value === null) return false;
      if (typeof value !== "boolean") return fail(`"${key}" must be true or false (no quotes)`);
      return value;
    };

    const slug = text("slug");
    if (!SLUG.test(slug)) fail(`"slug" may only use lowercase letters, numbers and dashes`);
    if (seen.has(slug)) fail("this slug is used twice");
    seen.add(slug);

    const collection = text("collection");
    if (!collectionSlugs.has(collection)) {
      fail(`"collection" is "${collection}", which is not a slug in collections.json`);
    }

    const checkImages = (list: string[]): string[] => {
      for (const image of list) {
        if (!image.startsWith("/")) {
          fail(`image "${image}" must start with "/" and point to a file in the public folder`);
        }
      }
      return list;
    };
    const images = checkImages(textList("images", true));
    if (images.length === 0) fail(`"images" needs at least one image path, e.g. ["/products/${slug}.jpg"]`);

    let stock: number | null = null;
    if (entry.stock !== undefined && entry.stock !== null) {
      if (typeof entry.stock !== "number" || !Number.isInteger(entry.stock) || entry.stock < 0) {
        fail(`"stock" must be a whole number (0 = sold out), or left out for made-to-order items`);
      }
      stock = entry.stock as number;
    }

    const shipping = (entry.shipping ?? "small") as ShippingClass;
    if (!SHIPPING.includes(shipping)) fail(`"shipping" must be one of: ${SHIPPING.join(", ")}`);

    const options: ProductOption[] = [];
    if (entry.options !== undefined && entry.options !== null) {
      if (!Array.isArray(entry.options)) fail(`"options" must be a list`);
      for (const rawOption of entry.options as unknown[]) {
        if (!isObject(rawOption) || typeof rawOption.name !== "string" || !rawOption.name.trim()) {
          return fail(`each option needs a "name", e.g. { "name": "Size", "values": ["Small", "Large"] }`);
        }
        const name = rawOption.name.trim();
        if (options.some((option) => option.name === name)) fail(`option "${name}" is listed twice`);
        if (!Array.isArray(rawOption.values) || rawOption.values.length === 0) {
          return fail(`option "${name}" needs a list of "values"`);
        }
        const values = (rawOption.values as unknown[]).map((rawValue) => {
          // A value is either plain text, or an object: { "label": "...", "add": 10, "images": [...] }.
          // "add" raises the price; "images" are the photos to show when it is chosen.
          if (typeof rawValue === "string" && rawValue.trim()) {
            return { label: rawValue.trim(), add: 0, images: [] };
          }
          if (isObject(rawValue) && typeof rawValue.label === "string" && rawValue.label.trim()) {
            const label = rawValue.label.trim();
            const add = rawValue.add === undefined ? 0 : dollars(`${name} -> add`, rawValue.add, true);
            const own = rawValue.images ?? [];
            if (!Array.isArray(own) || own.some((image) => typeof image !== "string")) {
              return fail(`option "${name}" -> "${label}": "images" must be a list of image paths`);
            }
            return { label, add, images: checkImages((own as string[]).map((image) => image.trim()).filter(Boolean)) };
          }
          return fail(`option "${name}" has a value that is not text or { "label": "...", "add": 10 }`);
        });
        if (new Set(values.map((value) => value.label)).size !== values.length) {
          fail(`option "${name}" lists the same value twice`);
        }
        options.push({ name, values });
      }
    }

    // Things that are only shown (a music video, say) need no price.
    const notForSale = flag("notForSale");
    const price = notForSale && entry.price === undefined ? 0 : dollars("price", entry.price, notForSale);

    let video: string | null = null;
    const videoLink = optionalText("video");
    if (videoLink) {
      video = toEmbedUrl(videoLink);
      if (!video) fail(`"video" must be a YouTube or Vimeo link, e.g. "https://www.youtube.com/watch?v=..."`);
    }
    let compareAtPrice: number | null = null;
    if (entry.compareAtPrice !== undefined && entry.compareAtPrice !== null) {
      compareAtPrice = dollars("compareAtPrice", entry.compareAtPrice);
      if (compareAtPrice <= price) compareAtPrice = null;
    }

    const product: Product = {
      slug,
      name: text("name"),
      collection,
      category: optionalText("category"),
      price,
      compareAtPrice,
      summary: text("summary"),
      description: textList("description", false),
      details: textList("details", false),
      care: optionalText("care"),
      images,
      options,
      leadTime: optionalText("leadTime") ?? "Made after you order",
      stock,
      readyToShip: flag("readyToShip"),
      shipping,
      featured: flag("featured"),
      quoteOnly: flag("quoteOnly"),
      notForSale,
      video,
      badge: optionalText("badge"),
    };
    // "hidden": true keeps a product in the file but takes it off the site.
    return { product, hidden: flag("hidden") };
  });

  return loaded.filter((entry) => !entry.hidden).map((entry) => entry.product);
}

export const collections: Collection[] = loadCollections();
export const products: Product[] = loadProducts(new Set(collections.map((c) => c.slug)));

export function getProduct(slug: string): Product | undefined {
  return products.find((product) => product.slug === slug);
}

export function getCollection(slug: string): Collection | undefined {
  return collections.find((collection) => collection.slug === slug);
}

export function productsInCollection(slug: string): Product[] {
  return products.filter((product) => product.collection === slug);
}

export type CategoryGroup = { name: string | null; products: Product[] };

/**
 * Split products by their "category", in the order the categories first appear
 * in products.json. Products without a category go in one last, unnamed group.
 */
export function groupByCategory(items: Product[]): CategoryGroup[] {
  const groups: CategoryGroup[] = [];
  for (const product of items) {
    if (product.category === null) continue;
    const group = groups.find((candidate) => candidate.name === product.category);
    if (group) group.products.push(product);
    else groups.push({ name: product.category, products: [product] });
  }
  const loose = items.filter((product) => product.category === null);
  if (loose.length > 0) groups.push({ name: null, products: loose });
  return groups;
}

/** The id used to link to a category section, e.g. "Band merch" -> "band-merch". */
export function categoryId(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

/** A few products that represent a collection: one from each category in turn. */
export function collectionHighlights(slug: string, limit = 4): Product[] {
  const queues = groupByCategory(productsInCollection(slug)).map((group) => [...group.products]);
  const picked: Product[] = [];
  while (picked.length < limit && queues.some((queue) => queue.length > 0)) {
    for (const queue of queues) {
      const next = queue.shift();
      if (next && picked.length < limit) picked.push(next);
    }
  }
  return picked;
}

export function featuredProducts(limit = 4): Product[] {
  const featured = products.filter((product) => product.featured);
  return (featured.length > 0 ? featured : products).slice(0, limit);
}

export function isSoldOut(product: Product): boolean {
  return product.stock !== null && product.stock <= 0;
}

/** Lowest possible price, used for "From $x" when options change the price. */
export function hasPriceRange(product: Product): boolean {
  return product.options.some((option) => option.values.some((value) => value.add !== 0));
}
