import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CollectionNav } from "@/components/CollectionNav";
import { ProductGrid } from "@/components/ProductCard";
import { categoryId, collections, getCollection, groupByCategory, productsInCollection } from "@/lib/catalog";

// These pages are built ahead of time, so moving between them only waits on
// one small cached file. That is fast enough that we skip a loading
// placeholder (this line tells Next.js that is on purpose).
export const instant = false;

// One page per entry in content/collections.json, built ahead of time.
export function generateStaticParams() {
  return collections.map((collection) => ({ slug: collection.slug }));
}

export async function generateMetadata({ params }: PageProps<"/collections/[slug]">): Promise<Metadata> {
  const collection = getCollection((await params).slug);
  if (!collection) return {};
  return {
    title: collection.name,
    description: collection.description,
    openGraph: { images: [collection.image] },
  };
}

export default async function CollectionPage({ params }: PageProps<"/collections/[slug]">) {
  const collection = getCollection((await params).slug);
  if (!collection) notFound();
  const items = productsInCollection(collection.slug);
  // Products that share a "category" are shown together under a heading.
  const groups = groupByCategory(items);
  const hasCategories = groups.some((group) => group.name !== null);

  return (
    <div className="container-page pt-12 md:pt-16">
      <header className="max-w-2xl">
        <p className="label text-muted">{collection.tagline}</p>
        <h1 className="mt-2 text-5xl md:text-6xl">{collection.name}</h1>
        <p className="mt-4 text-lg text-muted">{collection.description}</p>
      </header>
      <CollectionNav current={collection.slug} />
      {items.length === 0 ? (
        <p className="py-16 text-center text-muted">Nothing here just yet. Check back soon.</p>
      ) : hasCategories ? (
        <>
          <nav aria-label="Jump to a section" className="-mt-4 mb-12">
            <ul className="flex flex-wrap gap-x-6 gap-y-2">
              {groups.map((group) => (
                <li key={group.name ?? "more"}>
                  <a href={`#${categoryId(group.name ?? "More")}`} className="link">
                    {group.name ?? "More"}
                  </a>{" "}
                  <span className="text-sm text-muted">{group.products.length}</span>
                </li>
              ))}
            </ul>
          </nav>
          {groups.map((group, index) => (
            <section
              key={group.name ?? "more"}
              id={categoryId(group.name ?? "More")}
              className={`scroll-mt-28 ${index === 0 ? "" : "mt-20"}`}
            >
              <h2 className="mb-8 text-3xl md:text-4xl">{group.name ?? "More"}</h2>
              <ProductGrid products={group.products} preloadFirst={index === 0} />
            </section>
          ))}
        </>
      ) : (
        <ProductGrid products={items} preloadFirst />
      )}
    </div>
  );
}
