import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AddToCart } from "@/components/AddToCart";
import { ChevronDownIcon } from "@/components/Icons";
import { ProductGrid } from "@/components/ProductCard";
import { ProductGallery } from "@/components/ProductGallery";
import { ProductSelectionProvider } from "@/components/ProductSelection";
import { VideoEmbed } from "@/components/VideoEmbed";
import { categoryId, getCollection, getProduct, isSoldOut, products, productsInCollection } from "@/lib/catalog";
import { site } from "@/lib/site";

// These pages are built ahead of time, so moving between them only waits on
// one small cached file. That is fast enough that we skip a loading
// placeholder (this line tells Next.js that is on purpose).
export const instant = false;

// One page per entry in content/products.json, built ahead of time.
export function generateStaticParams() {
  return products.map((product) => ({ slug: product.slug }));
}

export async function generateMetadata({ params }: PageProps<"/products/[slug]">): Promise<Metadata> {
  const product = getProduct((await params).slug);
  if (!product) return {};
  return {
    title: product.name,
    description: product.summary,
    openGraph: { images: [product.images[0]] },
  };
}

function Accordion({ title, open = false, children }: { title: string; open?: boolean; children: React.ReactNode }) {
  return (
    <details open={open} className="group border-b border-line">
      <summary className="flex min-h-14 list-none items-center justify-between gap-4 py-3 [&::-webkit-details-marker]:hidden">
        <span className="label">{title}</span>
        <ChevronDownIcon className="size-4 transition group-open:rotate-180" />
      </summary>
      <div className="pb-6 text-ink/80">{children}</div>
    </details>
  );
}

export default async function ProductPage({ params }: PageProps<"/products/[slug]">) {
  const product = getProduct((await params).slug);
  if (!product) notFound();

  const collection = getCollection(product.collection);
  // "More from..." shows the same category first, then the rest of the collection.
  const others = productsInCollection(product.collection).filter((other) => other.slug !== product.slug);
  const related = [
    ...others.filter((other) => other.category === product.category),
    ...others.filter((other) => other.category !== product.category),
  ].slice(0, 4);
  const availability = isSoldOut(product)
    ? "Sold out"
    : product.stock !== null
      ? "In stock"
      : product.readyToShip
        ? "Ready to ship"
        : "Made to order";

  return (
    <div className="container-page pt-8 md:pt-12">
      <nav aria-label="Breadcrumb" className="text-sm text-muted">
        <ol className="flex flex-wrap gap-2">
          <li>
            <Link href="/shop" className="hover:text-ink">
              Shop
            </Link>
          </li>
          {collection && (
            <>
              <li aria-hidden="true">/</li>
              <li>
                <Link href={`/collections/${collection.slug}`} className="hover:text-ink">
                  {collection.name}
                </Link>
              </li>
              {product.category && (
                <>
                  <li aria-hidden="true">/</li>
                  <li>
                    <Link
                      href={`/collections/${collection.slug}#${categoryId(product.category)}`}
                      className="hover:text-ink"
                    >
                      {product.category}
                    </Link>
                  </li>
                </>
              )}
            </>
          )}
        </ol>
      </nav>

      <ProductSelectionProvider options={product.options} images={product.images}>
      <div className="mt-6 grid gap-10 lg:grid-cols-2 lg:gap-16">
        <div>
          {/* Something to watch leads with the video. Something for sale shows it under the photos. */}
          {product.video && product.notForSale ? (
            <VideoEmbed src={product.video} title={product.name} />
          ) : (
            <ProductGallery name={product.name} />
          )}
          {product.video && !product.notForSale && (
            <VideoEmbed src={product.video} title={`${product.name} video`} className="mt-6" />
          )}
        </div>

        <div className="lg:py-4">
          {collection && <p className="label text-muted">{collection.name}</p>}
          <h1 className="mt-2 text-4xl md:text-5xl">{product.name}</h1>
          <p className="mt-4 text-lg text-ink/80">{product.summary}</p>

          {!product.notForSale && (
          <>
          <div className="mt-6">
            <AddToCart
              product={{
                slug: product.slug,
                name: product.name,
                price: product.price,
                compareAtPrice: product.compareAtPrice,
                options: product.options,
                stock: product.stock,
                quoteOnly: product.quoteOnly,
              }}
              email={site.email}
            />
          </div>

          <dl className="mt-8 grid gap-4 bg-sand p-5 sm:grid-cols-2">
            <div>
              <dt className="label text-muted">{availability}</dt>
              <dd className="mt-1">{product.leadTime}</dd>
            </div>
            <div>
              <dt className="label text-muted">Shipping</dt>
              <dd className="mt-1">
                {product.shipping === "digital" ? (
                  `${site.shipping.classes.digital}, sent by email. No shipping charge.`
                ) : (
                  <>
                    {site.shipping.classes[product.shipping]}. Canada, US and worldwide.{" "}
                    <Link href="/shipping" className="link">
                      Rates
                    </Link>
                  </>
                )}
              </dd>
            </div>
          </dl>
          </>
          )}

          <div className="mt-8 border-t border-line">
            {product.description.length > 0 && (
              <Accordion title="About this piece" open>
                <div className="space-y-4">
                  {product.description.map((paragraph) => (
                    <p key={paragraph}>{paragraph}</p>
                  ))}
                </div>
              </Accordion>
            )}
            {product.details.length > 0 && (
              <Accordion title="Materials and details">
                <ul className="list-disc space-y-1.5 pl-5">
                  {product.details.map((detail) => (
                    <li key={detail}>{detail}</li>
                  ))}
                </ul>
              </Accordion>
            )}
            {product.care && (
              <Accordion title="Care">
                <p>{product.care}</p>
              </Accordion>
            )}
            {!product.notForSale && product.shipping !== "digital" && (
              <Accordion title="Shipping and returns">
                <p>
                  We ship across Canada, to the United States and internationally, and local pickup is free.
                  Shipping is calculated at checkout. If your order arrives damaged or is not right, tell us within
                  14 days and we will fix it. See{" "}
                  <Link href="/shipping" className="link">
                    shipping and returns
                  </Link>{" "}
                  for the details.
                </p>
              </Accordion>
            )}
          </div>
        </div>
      </div>
      </ProductSelectionProvider>

      {related.length > 0 && (
        <section className="pt-24">
          <h2 className="text-3xl md:text-4xl">More from {collection?.name ?? "the shop"}</h2>
          <div className="mt-8">
            <ProductGrid products={related} />
          </div>
        </section>
      )}
    </div>
  );
}
