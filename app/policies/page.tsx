import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy and terms",
  description: `How ${site.name} handles your information, and the terms of sale.`,
};

// Starter wording in plain language. Read it through and adjust it to how you
// actually run the shop before going live; it is not legal advice.
export default function PoliciesPage() {
  return (
    <div className="container-page pt-12 md:pt-16">
      <PageHeader eyebrow="The fine print" title="Privacy and terms" />

      <div className="mx-auto mt-14 max-w-3xl space-y-14 text-ink/80">
        <section>
          <h2 className="text-3xl text-ink">Privacy</h2>
          <div className="mt-3 space-y-3">
            <p>
              When you place an order we collect your name, email, phone number if you give it, shipping address
              and what you ordered. We use this only to make and deliver your order and to answer your questions.
            </p>
            <p>
              Payments are handled by Stripe and PayPal. Your card details go straight to them and never reach
              us. Order emails are sent through Resend. Each of these companies has its own privacy policy.
            </p>
            <p>
              Your cart is saved in your own browser. This site does not use advertising or tracking cookies, we
              do not keep customer accounts, and we never sell or share your information.
            </p>
            <p>
              To see, correct or delete the information we hold about you, email{" "}
              <a href={`mailto:${site.email}`} className="link">
                {site.email}
              </a>
              .
            </p>
          </div>
        </section>

        <section>
          <h2 className="text-3xl text-ink">Terms of sale</h2>
          <div className="mt-3 space-y-3">
            <p>
              Everything in the shop is made by hand, so small differences in grain, colour and size from the
              photos are normal and part of the work.
            </p>
            <p>
              Prices are in {site.currency}. Made-to-order pieces are started once payment is received. Lead
              times are our honest estimate and can shift a little with the seasons and material supply. If we
              are running late we will tell you.
            </p>
            <p>
              Orders paid by Interac e-Transfer are held for {site.payments.etransfer.holdDays} days while we
              wait for the transfer, then cancelled.
            </p>
            <p>
              Shipping costs, returns and repairs are covered on the{" "}
              <Link href="/shipping" className="link">
                shipping and returns
              </Link>{" "}
              page.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
