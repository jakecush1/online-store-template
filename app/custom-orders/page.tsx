import type { Metadata } from "next";
import { PageHeader } from "@/components/PageHeader";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Custom orders",
  description: "Ask us to build something to your size, wood or colour. We reply with a quote and a timeline.",
};

const STEPS = [
  {
    title: "Tell us what you need",
    text: "Send the size, material, colour and anything else that matters. A sketch or a photo of the space helps.",
  },
  {
    title: "We send a quote",
    text: "You get a price, a drawing where it is useful, and a realistic timeline, usually within two business days.",
  },
  {
    title: "We build it",
    text: "Once you approve the quote and pay a deposit, we get started and send progress photos along the way.",
  },
];

export default function CustomOrdersPage() {
  const subject = encodeURIComponent("Custom order request");
  const body = encodeURIComponent(
    "Hi,\n\nI would like to ask about a custom piece.\n\nWhat I have in mind:\n\nSize or dimensions:\n\nMaterial or colour:\n\nWhere it is shipping to:\n\nWhen I need it by:\n",
  );

  return (
    <div className="container-page pt-12 md:pt-16">
      <PageHeader eyebrow="Custom orders" title={site.customOrders.heading} intro={site.customOrders.text} />

      <ol className="mx-auto mt-14 grid max-w-5xl gap-10 md:grid-cols-3">
        {STEPS.map((step, index) => (
          <li key={step.title} className="border-t border-ink pt-5">
            <span className="font-display text-4xl text-spruce/40">{index + 1}</span>
            <h2 className="mt-2 text-2xl">{step.title}</h2>
            <p className="mt-2 text-muted">{step.text}</p>
          </li>
        ))}
      </ol>

      <section className="mx-auto mt-16 max-w-3xl bg-sand px-6 py-14 text-center md:px-16">
        <h2 className="text-3xl md:text-4xl">Start with an email</h2>
        <p className="mx-auto mt-3 max-w-xl text-muted">
          The button opens an email with a few questions already filled in. Answer what you can and we will take
          it from there.
        </p>
        <a href={`mailto:${site.email}?subject=${subject}&body=${body}`} className="btn btn-primary mt-6">
          Email {site.email}
        </a>
      </section>
    </div>
  );
}
