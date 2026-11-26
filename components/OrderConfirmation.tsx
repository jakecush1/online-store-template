import Link from "next/link";
import { countryName } from "@/lib/countries";
import { formatMoney } from "@/lib/money";
import { site } from "@/lib/site";
import { METHOD_LABELS, type Order } from "@/lib/types";
import { CheckIcon } from "./Icons";

type Props = {
  order: Order;
  /** Steps for paying by e-Transfer. Left out for orders that are already paid. */
  instructions?: string[];
};

export function OrderConfirmation({ order, instructions }: Props) {
  const { quote, address } = order;
  const awaitingPayment = Boolean(instructions?.length);

  return (
    <div className="mx-auto max-w-2xl">
      <div className="text-center">
        <span className="mx-auto inline-flex size-14 items-center justify-center rounded-full bg-spruce text-paper">
          <CheckIcon className="size-7" />
        </span>
        <h1 className="mt-6 text-4xl md:text-5xl">
          {awaitingPayment ? "Order received" : "Thank you for your order"}
        </h1>
        <p className="mt-4 text-lg text-muted">
          Order number <strong className="font-semibold text-ink">{order.number}</strong>
        </p>
        <p className="mt-2 text-muted">
          {awaitingPayment
            ? `One step left: send your e-Transfer. We have emailed these details to ${order.customer.email} as well.`
            : `A confirmation is on its way to ${order.customer.email}.`}
        </p>
      </div>

      {awaitingPayment && instructions && (
        <section className="mt-10 border border-spruce bg-white p-6 md:p-8">
          <h2 className="text-2xl">How to pay by Interac e-Transfer</h2>
          <ol className="mt-4 list-decimal space-y-2 pl-5">
            {instructions.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </section>
      )}

      <section className="mt-10 border border-line bg-white p-6 md:p-8">
        <h2 className="text-2xl">Order summary</h2>
        <ul className="mt-4 divide-y divide-line">
          {quote.lines.map((line) => (
            <li key={`${line.slug}-${line.variant}`} className="flex justify-between gap-6 py-4">
              <div>
                <p className="font-medium">
                  {line.qty} &times; {line.name}
                </p>
                {line.variant && <p className="text-sm text-muted">{line.variant}</p>}
                <p className="text-sm text-muted">{line.leadTime}</p>
              </div>
              <p className="whitespace-nowrap tabular-nums">{formatMoney(line.total)}</p>
            </li>
          ))}
        </ul>
        <dl className="mt-2 space-y-2 border-t border-line pt-4">
          <div className="flex justify-between">
            <dt>Subtotal</dt>
            <dd className="tabular-nums">{formatMoney(quote.subtotal)}</dd>
          </div>
          <div className="flex justify-between">
            <dt>{quote.shipping.label}</dt>
            <dd className="tabular-nums">{quote.shipping.amount ? formatMoney(quote.shipping.amount) : "Free"}</dd>
          </div>
          {quote.tax.amount > 0 && (
            <div className="flex justify-between">
              <dt>{quote.tax.label}</dt>
              <dd className="tabular-nums">{formatMoney(quote.tax.amount)}</dd>
            </div>
          )}
          <div className="flex justify-between border-t border-line pt-3 text-lg font-semibold">
            <dt>{awaitingPayment ? "Amount to send" : "Total paid"}</dt>
            <dd className="tabular-nums">
              {formatMoney(quote.total)} <span className="text-sm font-normal text-muted">{quote.currency}</span>
            </dd>
          </div>
        </dl>

        <div className="mt-6 grid gap-6 border-t border-line pt-6 sm:grid-cols-2">
          <div>
            <h3 className="label font-sans text-muted">{address ? "Shipping to" : "Delivery"}</h3>
            {address ? (
              <address className="mt-2 not-italic">
                {order.customer.name}
                <br />
                {address.line1}
                {address.line2 && (
                  <>
                    <br />
                    {address.line2}
                  </>
                )}
                <br />
                {[address.city, address.province, address.postalCode].filter(Boolean).join(", ")}
                <br />
                {countryName(address.country)}
              </address>
            ) : (
              <p className="mt-2">
                {quote.digitalOnly
                  ? `By email, to ${order.customer.email}.`
                  : `${site.shipping.pickup.label}. We will email you to arrange a time.`}
              </p>
            )}
          </div>
          <div>
            <h3 className="label font-sans text-muted">Payment</h3>
            <p className="mt-2">{METHOD_LABELS[order.method]}</p>
            {order.notes && (
              <>
                <h3 className="label mt-5 font-sans text-muted">Your note</h3>
                <p className="mt-2 whitespace-pre-line">{order.notes}</p>
              </>
            )}
          </div>
        </div>
      </section>

      <section className="mt-10 text-center">
        <h2 className="text-2xl">What happens next</h2>
        <p className="mx-auto mt-3 max-w-xl text-muted">
          {awaitingPayment ? "Once your transfer arrives, we" : "We"}{" "}
          {quote.digitalOnly
            ? "will email your download, usually within one business day."
            : "start on your order. Handmade pieces take the lead time shown above, and we will email tracking when it ships."}{" "}
          Questions? Write to{" "}
          <a href={`mailto:${site.email}?subject=${encodeURIComponent(`Order ${order.number}`)}`} className="link">
            {site.email}
          </a>
          .
        </p>
        <Link href="/shop" className="btn btn-outline mt-8">
          Keep browsing
        </Link>
      </section>
    </div>
  );
}
