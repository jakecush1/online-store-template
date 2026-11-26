import Link from "next/link";
import { getCollection, hasPriceRange, isSoldOut } from "@/lib/catalog";
import { formatMoney } from "@/lib/money";
import type { Product } from "@/lib/types";
import { ProductImage } from "./ProductImage";

/** The small tag in the corner of a product photo, if the product needs one. */
function badgeFor(product: Product): string | null {
  if (product.notForSale) return product.badge ?? (product.video ? "Watch" : null);
  if (isSoldOut(product)) return "Sold out";
  if (product.badge) return product.badge;
  if (product.quoteOnly) return "By quote";
  if (product.compareAtPrice) return "Sale";
  if (product.stock !== null && product.stock <= 5) return `Only ${product.stock} left`;
  return null;
}

export function ProductCard({ product, preload = false }: { product: Product; preload?: boolean }) {
  const badge = badgeFor(product);
  const collection = getCollection(product.collection);
  const from = hasPriceRange(product) || product.quoteOnly;

  return (
    <Link href={`/products/${product.slug}`} className="group block">
      <div className="relative aspect-square overflow-hidden bg-sand">
        <ProductImage
          src={product.images[0]}
          alt={product.name}
          sizes="(min-width: 1024px) 25vw, 50vw"
          preload={preload}
          className="transition duration-500 group-hover:scale-[1.03]"
        />
        {badge && <span className="label absolute left-3 top-3 bg-paper px-2.5 py-1.5">{badge}</span>}
      </div>
      <div className="mt-4">
        {collection && <p className="label text-muted">{collection.name}</p>}
        <h3 className="mt-1.5 font-sans text-base font-medium tracking-normal group-hover:text-spruce">{product.name}</h3>
        {!product.notForSale && (
          <p className="mt-1 tabular-nums">
            {from && <span className="text-muted">From </span>}
            {formatMoney(product.price)}
            {product.compareAtPrice && (
              <s className="ml-2 text-muted">{formatMoney(product.compareAtPrice)}</s>
            )}
          </p>
        )}
      </div>
    </Link>
  );
}

export function ProductGrid({ products, preloadFirst = false }: { products: Product[]; preloadFirst?: boolean }) {
  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-10 md:gap-x-6 lg:grid-cols-4">
      {products.map((product, index) => (
        <li key={product.slug}>
          <ProductCard product={product} preload={preloadFirst && index < 4} />
        </li>
      ))}
    </ul>
  );
}
