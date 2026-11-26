import Link from "next/link";
import { site } from "@/lib/site";

/** Shown on the order pages when there is no confirmed order to display. */
export function OrderMessage({ title, text, showCheckoutLink = true }: { title: string; text: string; showCheckoutLink?: boolean }) {
  return (
    <div className="mx-auto max-w-xl py-16 text-center">
      <h1 className="text-4xl md:text-5xl">{title}</h1>
      <p className="mt-4 text-lg text-muted">{text}</p>
      <p className="mt-2 text-muted">
        Need a hand? Email{" "}
        <a href={`mailto:${site.email}`} className="link">
          {site.email}
        </a>
        .
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        {showCheckoutLink && (
          <Link href="/checkout" className="btn btn-primary">
            Back to checkout
          </Link>
        )}
        <Link href="/shop" className="btn btn-outline">
          Browse the shop
        </Link>
      </div>
    </div>
  );
}

export function OrderLoading() {
  return <p className="py-28 text-center text-lg text-muted">Confirming your order&hellip;</p>;
}
