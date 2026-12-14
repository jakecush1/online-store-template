"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useState } from "react";
import { cart, useCart, useHydrated } from "@/lib/cart-store";
import type { Region } from "@/lib/countries";
import { formatMoney } from "@/lib/money";
import type { PaymentOption } from "@/lib/payments";
import { site } from "@/lib/site";
import type { CheckoutRequest, PaymentMethod, Quote } from "@/lib/types";
import { withBase } from "@/lib/base";

/** Where the e-Transfer confirmation page finds the order that was just placed. */
export const LAST_ORDER_KEY = "last-order";

const METHOD_COPY: Record<PaymentMethod, { title: string; text: string; button: string }> = {
  card: {
    title: "Card, Apple Pay or Google Pay",
    text: "Visa, Mastercard and Amex. Apple Pay and Google Pay appear automatically on devices that support them. You will pay on Stripe's secure page.",
    button: "Continue to payment",
  },
  paypal: {
    title: "PayPal",
    text: "You will be sent to PayPal to approve the payment, then brought back here.",
    button: "Continue to PayPal",
  },
  etransfer: {
    title: "Interac e-Transfer",
    text: "For customers with a Canadian bank account. Place your order now and we will email you where to send the transfer. We start making it once the transfer arrives.",
    button: "Place order",
  },
};

type Props = {
  countries: Region[];
  provinces: Region[];
  states: Region[];
};

type QuoteResult = {
  /** The request this result answers, so stale answers can be told apart. */
  key: string;
  quote: Quote | null;
  error: string | null;
  methods: PaymentOption[];
};

const EMPTY_FORM = {
  name: "",
  email: "",
  phone: "",
  delivery: "ship" as "ship" | "pickup",
  line1: "",
  line2: "",
  city: "",
  province: "",
  postalCode: "",
  country: "CA",
  notes: "",
  website: "",
};

function TextField({
  label,
  optional = false,
  className = "",
  ...input
}: { label: string; optional?: boolean; className?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">
        {label} {optional && <span className="font-normal text-muted">(optional)</span>}
      </label>
      <input id={id} className="field" required={!optional} {...input} />
    </div>
  );
}

export function CheckoutForm({ countries, provinces, states }: Props) {
  const router = useRouter();
  const hydrated = useHydrated();
  const { lines } = useCart();
  const [form, setForm] = useState(EMPTY_FORM);
  const [method, setMethod] = useState<PaymentMethod | null>(null);
  const [result, setResult] = useState<QuoteResult | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const provinceId = useId();
  const countryId = useId();
  const notesId = useId();

  const set = (key: keyof typeof EMPTY_FORM) => (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm((previous) => ({ ...previous, [key]: event.target.value }));

  const pickup = form.delivery === "pickup";
  const items = useMemo(() => lines.map(({ slug, options, qty }) => ({ slug, options, qty })), [lines]);

  // Ask the server to price the cart whenever the cart or destination changes.
  const quoteRequest = JSON.stringify({
    items,
    destination: { pickup, country: form.country, province: form.province },
  });

  useEffect(() => {
    if (quoteRequest.includes('"items":[]')) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(withBase("/api/quote"), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: quoteRequest,
          signal: controller.signal,
        });
        const data = await response.json();
        setResult({
          key: quoteRequest,
          quote: data.quote ?? null,
          error: response.ok ? null : (data.error ?? "We could not price your cart."),
          methods: data.methods ?? [],
        });
      } catch {
        if (controller.signal.aborted) return;
        setResult((previous) => ({
          key: quoteRequest,
          quote: null,
          error: "We could not reach the store. Check your connection and try again.",
          methods: previous?.methods ?? [],
        }));
      }
    }, 150);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [quoteRequest]);

  // Coming back from Stripe or PayPal with the Back button restores this page as it was.
  useEffect(() => {
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) setSubmitting(false);
    };
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, []);

  const quoting = result?.key !== quoteRequest;
  const quote = result?.quote ?? null;
  const quoteError = quoting ? null : (result?.error ?? null);
  const methods = result?.methods ?? [];
  const usable = methods.filter((option) => option.enabled);
  const activeMethod = method && usable.some((option) => option.id === method) ? method : (usable[0]?.id ?? null);
  const regions = form.country === "CA" ? provinces : form.country === "US" ? states : null;
  // A cart of downloads has nothing to ship, so the address fields are hidden.
  const digitalOnly = quote?.digitalOnly ?? false;

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!activeMethod || submitting) return;
    setSubmitting(true);
    setError(null);

    const payload: CheckoutRequest = {
      items,
      customer: { name: form.name, email: form.email, phone: form.phone },
      delivery: digitalOnly ? "digital" : form.delivery,
      address: {
        line1: form.line1,
        line2: form.line2,
        city: form.city,
        province: form.province,
        postalCode: form.postalCode,
        country: form.country,
      },
      notes: form.notes,
      website: form.website,
    };

    try {
      const endpoint = activeMethod === "card" ? "stripe" : activeMethod;
      const response = await fetch(withBase(`/api/checkout/${endpoint}`), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }).catch(() => null);
      if (!response) throw new Error("We could not reach the store. Check your connection and try again.");

      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error ?? "Something went wrong. Please try again.");

      if (activeMethod === "etransfer") {
        window.sessionStorage.setItem(LAST_ORDER_KEY, JSON.stringify(data));
        router.push("/order/etransfer");
        return;
      }
      // Card and PayPal finish on their own secure pages.
      window.location.assign(data.url);
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "Something went wrong. Please try again.");
      setSubmitting(false);
    }
  }

  if (!hydrated) {
    return <p className="py-24 text-center text-muted">Loading your cart&hellip;</p>;
  }

  if (lines.length === 0) {
    return (
      <div className="py-24 text-center">
        <p className="text-lg text-muted">Your cart is empty.</p>
        <Link href="/shop" className="btn btn-primary mt-6">
          Browse the shop
        </Link>
      </div>
    );
  }

  const countryField = (
    <div>
      <label htmlFor={countryId} className="mb-1.5 block text-sm font-medium">
        Country
      </label>
      <select
        id={countryId}
        className="field"
        value={form.country}
        autoComplete="country"
        required
        onChange={(event) => setForm((previous) => ({ ...previous, country: event.target.value, province: "" }))}
      >
        {countries.map((country) => (
          <option key={country.code} value={country.code}>
            {country.name}
          </option>
        ))}
      </select>
    </div>
  );

  const provinceField = (
    <div>
      <label htmlFor={provinceId} className="mb-1.5 block text-sm font-medium">
        {form.country === "CA" ? "Province" : form.country === "US" ? "State" : "State or region"}{" "}
        {!regions && <span className="font-normal text-muted">(optional)</span>}
      </label>
      {regions ? (
        <select id={provinceId} className="field" value={form.province} onChange={set("province")} autoComplete="address-level1" required>
          <option value="">Choose&hellip;</option>
          {regions.map((region) => (
            <option key={region.code} value={region.code}>
              {region.name}
            </option>
          ))}
        </select>
      ) : (
        <input id={provinceId} className="field" value={form.province} onChange={set("province")} autoComplete="address-level1" maxLength={80} />
      )}
    </div>
  );

  return (
    <form onSubmit={submit} className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_26rem] lg:gap-16">
      <div className="space-y-12">
        <section>
          <h2 className="text-2xl">Contact</h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <TextField label="Full name" value={form.name} onChange={set("name")} autoComplete="name" maxLength={100} className="sm:col-span-2" />
            <TextField label="Email" type="email" value={form.email} onChange={set("email")} autoComplete="email" maxLength={254} />
            <TextField label="Phone" type="tel" value={form.phone} onChange={set("phone")} autoComplete="tel" maxLength={30} optional />
          </div>
          {/* Hidden from people; bots that fill it in are rejected. */}
          <div className="hidden" aria-hidden="true">
            <label>
              Website
              <input type="text" tabIndex={-1} autoComplete="off" value={form.website} onChange={set("website")} />
            </label>
          </div>
        </section>

        <section>
          <h2 className="text-2xl">Delivery</h2>
          {digitalOnly ? (
            <>
              <p className="mt-3 text-muted">
                Nothing to ship. We will email your download to the address above.
              </p>
              {/* Sales tax depends on where the buyer is, so ask only when tax is switched on. */}
              {site.tax.enabled && (
                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  {countryField}
                  {provinceField}
                </div>
              )}
            </>
          ) : (
            <>
              {site.shipping.pickup.enabled && (
                <fieldset className="mt-5 grid gap-3 sm:grid-cols-2">
                  <legend className="sr-only">Delivery method</legend>
                  {(["ship", "pickup"] as const).map((option) => (
                    <label
                      key={option}
                      className={`flex gap-3 border bg-white p-4 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-spruce ${
                        form.delivery === option ? "border-ink" : "border-line"
                      }`}
                    >
                      <input
                        type="radio"
                        name="delivery"
                        value={option}
                        checked={form.delivery === option}
                        onChange={set("delivery")}
                        className="mt-1 accent-spruce"
                      />
                      <span>
                        <span className="block font-medium">{option === "ship" ? "Ship it to me" : site.shipping.pickup.label}</span>
                        <span className="block text-sm text-muted">
                          {option === "ship" ? "Canada, the US and worldwide." : site.shipping.pickup.note}
                        </span>
                      </span>
                    </label>
                  ))}
                </fieldset>
              )}

              {!pickup && (
                <div className="mt-5 grid gap-4 sm:grid-cols-6">
                  <div className="sm:col-span-6">{countryField}</div>
                  <TextField label="Street address" value={form.line1} onChange={set("line1")} autoComplete="address-line1" maxLength={100} className="sm:col-span-6" />
                  <TextField label="Apartment, suite, etc." value={form.line2} onChange={set("line2")} autoComplete="address-line2" maxLength={100} optional className="sm:col-span-6" />
                  <TextField label="City or town" value={form.city} onChange={set("city")} autoComplete="address-level2" maxLength={80} className="sm:col-span-2" />
                  <div className="sm:col-span-2">{provinceField}</div>
                  <TextField
                    label={form.country === "US" ? "ZIP code" : "Postal code"}
                    value={form.postalCode}
                    onChange={set("postalCode")}
                    autoComplete="postal-code"
                    maxLength={20}
                    optional={!regions}
                    className="sm:col-span-2"
                  />
                </div>
              )}
            </>
          )}
        </section>

        <section>
          <h2 className="text-2xl">
            <label htmlFor={notesId}>Order notes</label>
          </h2>
          <p className="mt-2 text-sm text-muted">
            Everything is made to order, so tell us if you would like something adjusted. Optional.
          </p>
          <textarea id={notesId} className="field mt-4" rows={3} maxLength={500} value={form.notes} onChange={set("notes")} />
        </section>

        <section>
          <h2 className="text-2xl">Payment</h2>
          {methods.length === 0 ? (
            <p className="mt-5 text-muted">
              {result
                ? `Online checkout is not switched on yet. Email ${site.email} and we will take your order by hand.`
                : "Loading payment options…"}
            </p>
          ) : (
            <fieldset className="mt-5 space-y-3">
              <legend className="sr-only">Payment method</legend>
              {methods.map((option) => (
                <label
                  key={option.id}
                  className={`flex gap-3 border bg-white p-4 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-spruce ${
                    activeMethod === option.id ? "border-ink" : "border-line"
                  } ${option.enabled ? "" : "opacity-60"}`}
                >
                  <input
                    type="radio"
                    name="payment"
                    value={option.id}
                    checked={activeMethod === option.id}
                    disabled={!option.enabled}
                    onChange={() => setMethod(option.id)}
                    className="mt-1 accent-spruce"
                  />
                  <span>
                    <span className="block font-medium">{METHOD_COPY[option.id].title}</span>
                    <span className="block text-sm text-muted">{METHOD_COPY[option.id].text}</span>
                    {option.hint && <span className="mt-1 block text-sm font-medium text-clay">{option.hint}</span>}
                  </span>
                </label>
              ))}
            </fieldset>
          )}
        </section>
      </div>

      <aside className="lg:sticky lg:top-28 lg:self-start">
        <div className="border border-line bg-white p-6">
          <div className="flex items-baseline justify-between">
            <h2 className="text-2xl">Your order</h2>
            <button type="button" onClick={cart.open} className="link text-sm">
              Edit cart
            </button>
          </div>

          <ul className="mt-4 divide-y divide-line">
            {lines.map((line) => (
              <li key={line.id} className="flex gap-4 py-4">
                <div className="relative size-16 shrink-0 overflow-hidden bg-sand">
                  <Image src={withBase(line.image)} alt="" fill sizes="64px" className="object-cover" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{line.name}</p>
                  {line.variant && <p className="text-sm text-muted">{line.variant}</p>}
                  <p className="text-sm text-muted">Qty {line.qty}</p>
                </div>
                <p className="whitespace-nowrap tabular-nums">{formatMoney(line.unitPrice * line.qty)}</p>
              </li>
            ))}
          </ul>

          <dl className={`space-y-2 border-t border-line pt-4 transition-opacity ${quoting ? "opacity-50" : ""}`} aria-busy={quoting}>
            <div className="flex justify-between">
              <dt>Subtotal</dt>
              <dd className="tabular-nums">{quote ? formatMoney(quote.subtotal) : "…"}</dd>
            </div>
            <div className="flex justify-between">
              <dt>{quote?.shipping.label ?? "Shipping"}</dt>
              <dd className="tabular-nums">{quote ? (quote.shipping.amount ? formatMoney(quote.shipping.amount) : "Free") : "…"}</dd>
            </div>
            {quote && quote.tax.amount > 0 && (
              <div className="flex justify-between">
                <dt>{quote.tax.label}</dt>
                <dd className="tabular-nums">{formatMoney(quote.tax.amount)}</dd>
              </div>
            )}
            <div className="flex justify-between border-t border-line pt-3 text-lg font-semibold">
              <dt>Total</dt>
              <dd className="tabular-nums">
                {quote ? formatMoney(quote.total) : "…"}{" "}
                <span className="text-sm font-normal text-muted">{site.currency}</span>
              </dd>
            </div>
          </dl>

          {(quoteError || error) && (
            <p role="alert" className="mt-4 border border-clay bg-clay/5 p-3 text-sm text-clay">
              {error ?? quoteError}
            </p>
          )}

          <button
            type="submit"
            className="btn btn-primary mt-5 w-full"
            disabled={submitting || quoting || !quote || Boolean(quoteError) || !activeMethod}
          >
            {submitting ? "One moment…" : activeMethod ? METHOD_COPY[activeMethod].button : "Place order"}
          </button>
          <p className="mt-3 text-center text-sm text-muted">
            Made to order. Lead times are shown on each product page.
          </p>
        </div>
      </aside>
    </form>
  );
}
