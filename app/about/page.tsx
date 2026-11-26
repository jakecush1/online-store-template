import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";
import { ProductImage } from "@/components/ProductImage";
import { collections } from "@/lib/catalog";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "About",
  description: site.description,
};

export default function AboutPage() {
  return (
    <div className="container-page pt-12 md:pt-16">
      <PageHeader eyebrow="About us" title={site.story.heading} intro={site.description} />

      <div className="mx-auto mt-12 max-w-2xl space-y-5 text-lg text-ink/80">
        {site.story.paragraphs.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </div>

      <section className="pt-20">
        <h2 className="text-center text-4xl md:text-5xl">The workshops</h2>
        <ul className="mt-12 grid gap-12 md:grid-cols-2">
          {collections.map((collection) => (
            <li key={collection.slug} className="grid grid-cols-[7rem_1fr] gap-5 sm:grid-cols-[10rem_1fr] sm:gap-6">
              <div className="relative aspect-square overflow-hidden bg-sand">
                <ProductImage src={collection.image} alt="" sizes="160px" />
              </div>
              <div>
                <h3 className="text-2xl">{collection.name}</h3>
                <p className="mt-2 text-muted">{collection.description}</p>
                <Link href={`/collections/${collection.slug}`} className="link mt-3 inline-block">
                  Shop {collection.name}
                </Link>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-20 bg-sand px-6 py-14 text-center md:px-16">
        <h2 className="text-3xl md:text-4xl">Say hello</h2>
        <p className="mx-auto mt-3 max-w-xl text-muted">
          We are based in {site.location}. Questions, custom requests and wholesale enquiries are all welcome.
        </p>
        <a href={`mailto:${site.email}`} className="btn btn-primary mt-6">
          {site.email}
        </a>
      </section>
    </div>
  );
}
