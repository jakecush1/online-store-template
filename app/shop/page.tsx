import type { Metadata } from "next";
import { CollectionNav } from "@/components/CollectionNav";
import { ProductGrid } from "@/components/ProductCard";
import { products } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "Shop all",
  description: "Everything we make, in one place. Handmade in Canada, made to order, shipped anywhere.",
};

export default function ShopPage() {
  return (
    <div className="container-page pt-12 md:pt-16">
      <header className="max-w-2xl">
        <p className="label text-muted">The shop</p>
        <h1 className="mt-2 text-5xl md:text-6xl">Everything we make</h1>
        <p className="mt-4 text-lg text-muted">
          {products.length} pieces from our workshops. Most are made by hand after you order; the rest ship from
          the shelf.
        </p>
      </header>
      <CollectionNav />
      <ProductGrid products={products} preloadFirst />
    </div>
  );
}
