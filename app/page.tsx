import Image from "next/image";
import Link from "next/link";
import { ArrowRightIcon, GlobeIcon, HammerIcon, LeafIcon, PencilIcon } from "@/components/Icons";
import { ProductGrid } from "@/components/ProductCard";
import { ProductImage } from "@/components/ProductImage";
import { collectionHighlights, collections, featuredProducts, getCollection } from "@/lib/catalog";
import { site } from "@/lib/site";
import { withBase } from "@/lib/base";

// Home page. All of the wording comes from content/site.json.

const VALUE_ICONS = [HammerIcon, LeafIcon, GlobeIcon, PencilIcon];

// How many columns the collection row uses on wide screens, by number of collections.
const COLLECTION_COLUMNS: Record<number, string> = { 5: "lg:grid-cols-5", 6: "lg:grid-cols-3" };

export default function HomePage() {
  const { hero } = site;
  // Each collection named in "spotlightCollections" gets its own row of four products.
  const spotlights = site.spotlightCollections.flatMap((slug) => {
    const collection = getCollection(slug);
    const items = collection ? collectionHighlights(slug, 4) : [];
    return collection && items.length > 0 ? [{ collection, items }] : [];
  });

  return (
    <>
      {/* Hero */}
      <section className="relative isolate overflow-hidden bg-sand">
        <Image src={withBase(hero.image)} alt="" fill preload sizes="100vw" className="-z-10 object-cover object-bottom" />
        <div className="container-page min-h-[36rem] pb-64 pt-14 md:min-h-[44rem] md:pt-24">
          <p className="label text-spruce">{hero.eyebrow}</p>
          <h1 className="mt-4 max-w-2xl text-5xl leading-[1.05] md:text-7xl">{hero.heading}</h1>
          <p className="mt-6 max-w-lg text-lg text-ink/80">{hero.text}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href={hero.primaryLink.href} className="btn btn-primary">
              {hero.primaryLink.label}
            </Link>
            <Link href={hero.secondaryLink.href} className="btn btn-outline bg-paper/70">
              {hero.secondaryLink.label}
            </Link>
          </div>
        </div>
      </section>

      {/* What makes the shop different */}
      <section className="border-b border-line">
        <ul className="container-page grid gap-x-8 gap-y-8 py-12 sm:grid-cols-2 lg:grid-cols-4">
          {site.values.map((value, index) => {
            const Icon = VALUE_ICONS[index % VALUE_ICONS.length];
            return (
              <li key={value.title} className="flex gap-4">
                <Icon className="mt-0.5 size-6 shrink-0 text-spruce" />
                <div>
                  <h2 className="font-sans text-base font-semibold tracking-normal">{value.title}</h2>
                  <p className="mt-1 text-sm text-muted">{value.text}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Collections */}
      <section className="container-page pt-20">
        <div className="flex items-end justify-between gap-6">
          <div>
            <p className="label text-muted">The makers</p>
            <h2 className="mt-2 text-4xl md:text-5xl">Shop by workshop</h2>
          </div>
          <Link href="/shop" className="link hidden items-center gap-2 whitespace-nowrap sm:inline-flex">
            Shop everything <ArrowRightIcon className="size-4" />
          </Link>
        </div>
        <ul
          className={`mt-10 grid grid-cols-2 gap-x-4 gap-y-10 md:gap-x-6 ${
            COLLECTION_COLUMNS[collections.length] ?? "lg:grid-cols-4"
          }`}
        >
          {collections.map((collection) => (
            <li key={collection.slug}>
              <Link href={`/collections/${collection.slug}`} className="group block">
                <div className="relative aspect-[4/5] overflow-hidden bg-sand">
                  <ProductImage
                    src={collection.image}
                    alt=""
                    sizes="(min-width: 1024px) 25vw, 50vw"
                    className="transition duration-500 group-hover:scale-[1.03]"
                  />
                </div>
                <h3 className="mt-4 text-2xl group-hover:text-spruce">{collection.name}</h3>
                <p className="mt-1 text-sm text-muted">{collection.tagline}</p>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* Featured products */}
      <section className="container-page pt-24">
        <div className="flex items-end justify-between gap-6">
          <div>
            <p className="label text-muted">On the bench</p>
            <h2 className="mt-2 text-4xl md:text-5xl">Workshop favourites</h2>
          </div>
          <Link href="/shop" className="link hidden items-center gap-2 whitespace-nowrap sm:inline-flex">
            View all <ArrowRightIcon className="size-4" />
          </Link>
        </div>
        <div className="mt-10">
          <ProductGrid products={featuredProducts(8)} />
        </div>
      </section>

      {/* How made-to-order works */}
      <section className="mt-24 bg-sand">
        <div className="container-page py-20">
          <p className="label text-center text-muted">Made to order</p>
          <h2 className="mt-2 text-center text-4xl md:text-5xl">How it works</h2>
          <ol className="mt-12 grid gap-10 md:grid-cols-3">
            {site.process.map((step, index) => (
              <li key={step.title} className="text-center">
                <span className="font-display text-5xl text-spruce/40">{index + 1}</span>
                <h3 className="mt-3 text-2xl">{step.title}</h3>
                <p className="mx-auto mt-2 max-w-xs text-muted">{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Story */}
      <section className="container-page grid items-center gap-10 pt-24 md:grid-cols-2 md:gap-16">
        <div className="relative aspect-[4/3] overflow-hidden bg-sand md:aspect-square">
          <ProductImage src={site.story.image} alt="" sizes="(min-width: 768px) 50vw, 100vw" />
        </div>
        <div>
          <p className="label text-muted">Our story</p>
          <h2 className="mt-2 text-4xl md:text-5xl">{site.story.heading}</h2>
          {site.story.paragraphs.map((paragraph) => (
            <p key={paragraph} className="mt-5 text-lg text-ink/80">
              {paragraph}
            </p>
          ))}
          <Link href="/about" className="btn btn-outline mt-8">
            Meet the makers
          </Link>
        </div>
      </section>

      {/* Collections in the spotlight */}
      {spotlights.map(({ collection, items }) => (
        <section key={collection.slug} className="container-page pt-24">
          <div className="flex items-end justify-between gap-6">
            <div>
              <p className="label text-muted">In the spotlight</p>
              <h2 className="mt-2 text-4xl md:text-5xl">{collection.name}</h2>
              <p className="mt-3 max-w-xl text-muted">{collection.description}</p>
            </div>
            <Link
              href={`/collections/${collection.slug}`}
              className="link hidden items-center gap-2 whitespace-nowrap sm:inline-flex"
            >
              See the collection <ArrowRightIcon className="size-4" />
            </Link>
          </div>
          <div className="mt-10">
            <ProductGrid products={items} />
          </div>
        </section>
      ))}

      {/* Custom orders */}
      <section className="container-page pt-24">
        <div className="bg-spruce px-6 py-16 text-center text-paper md:px-16 md:py-20">
          <h2 className="text-4xl md:text-5xl">{site.customOrders.heading}</h2>
          <p className="mx-auto mt-4 max-w-xl text-lg text-paper/80">{site.customOrders.text}</p>
          <Link href="/custom-orders" className="btn mt-8 border border-paper bg-paper text-spruce hover:bg-transparent hover:text-paper">
            Start a custom order
          </Link>
        </div>
      </section>
    </>
  );
}
