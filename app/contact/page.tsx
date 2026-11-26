import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Contact",
  description: `Get in touch with ${site.name}.`,
};

export default function ContactPage() {
  return (
    <div className="container-page pt-12 md:pt-16">
      <PageHeader
        eyebrow="Contact"
        title="Get in touch"
        intro="A real person reads every message. We usually reply within two business days."
      />

      <div className="mx-auto mt-14 grid max-w-4xl gap-6 md:grid-cols-3">
        <section className="border border-line bg-white p-6">
          <h2 className="text-2xl">Email</h2>
          <p className="mt-2 text-muted">Orders, questions and wholesale.</p>
          <a href={`mailto:${site.email}`} className="link mt-4 inline-block break-all">
            {site.email}
          </a>
        </section>
        <section className="border border-line bg-white p-6">
          <h2 className="text-2xl">Custom work</h2>
          <p className="mt-2 text-muted">Want a different size, wood or colour?</p>
          <Link href="/custom-orders" className="link mt-4 inline-block">
            How custom orders work
          </Link>
        </section>
        <section className="border border-line bg-white p-6">
          <h2 className="text-2xl">Where we are</h2>
          <p className="mt-2 text-muted">{site.location}</p>
          {site.shipping.pickup.enabled && (
            <p className="mt-4">{site.shipping.pickup.label} is available by appointment.</p>
          )}
        </section>
      </div>
    </div>
  );
}
