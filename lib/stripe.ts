import "server-only";
import Stripe from "stripe";
import { sendOrderEmails } from "./email";
import { site } from "./site";
import { packOrder, unpackOrder } from "./token";
import type { Order } from "./types";
import { basePath } from "./base";

// Cards, Apple Pay and Google Pay, through Stripe's hosted Checkout page.
// Stripe shows Apple Pay / Google Pay automatically on devices that support
// them. There is no monthly fee; Stripe keeps a percentage of each payment.

let client: Stripe | null = null;

export function getStripe(): Stripe {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("STRIPE_SECRET_KEY is not set.");
  client ??= new Stripe(key);
  return client;
}

/** Create a Checkout page for this order and return its URL. */
export async function createStripeCheckout(order: Order, origin: string): Promise<string> {
  const { quote } = order;
  const currency = quote.currency.toLowerCase();

  const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = quote.lines.map((line) => ({
    quantity: line.qty,
    price_data: {
      currency,
      unit_amount: line.unitPrice,
      product_data: {
        name: line.variant ? `${line.name} (${line.variant})` : line.name,
        description: line.leadTime,
      },
    },
  }));
  // Shipping and tax are added as plain lines so the total always matches ours.
  if (quote.shipping.amount > 0) {
    lineItems.push({
      quantity: 1,
      price_data: { currency, unit_amount: quote.shipping.amount, product_data: { name: quote.shipping.label } },
    });
  }
  if (quote.tax.amount > 0) {
    lineItems.push({
      quantity: 1,
      price_data: { currency, unit_amount: quote.tax.amount, product_data: { name: quote.tax.label } },
    });
  }

  const session = await getStripe().checkout.sessions.create({
    mode: "payment",
    line_items: lineItems,
    client_reference_id: order.number,
    customer_email: order.customer.email,
    submit_type: "pay",
    // The whole order rides along in metadata and is read back after payment.
    metadata: { order_number: order.number, ...packOrder(order) },
    payment_intent_data: {
      description: `${site.name} order ${order.number}`,
      receipt_email: order.customer.email,
      // Readable in the Stripe dashboard, as a backup record of the order.
      metadata: {
        order_number: order.number,
        customer_name: order.customer.name,
        customer_phone: order.customer.phone,
        delivery: order.address ? "Ship" : order.quote.digitalOnly ? "By email" : site.shipping.pickup.label,
        order_notes: order.notes,
      },
      ...(order.address
        ? {
            shipping: {
              name: order.customer.name,
              phone: order.customer.phone || undefined,
              address: {
                line1: order.address.line1,
                line2: order.address.line2 || undefined,
                city: order.address.city,
                state: order.address.province || undefined,
                postal_code: order.address.postalCode || undefined,
                country: order.address.country,
              },
            },
          }
        : {}),
    },
    success_url: `${origin}${basePath}/order/stripe?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin}${basePath}/checkout`,
  });

  if (!session.url) throw new Error("Stripe did not return a checkout URL.");
  return session.url;
}

/** True when a webhook is set up, in which case the webhook sends the order emails. */
export function stripeWebhookConfigured(): boolean {
  return Boolean(process.env.STRIPE_WEBHOOK_SECRET);
}

/**
 * Look up a finished Checkout session and return its order.
 *
 * With sendEmails, the order emails go out once: a flag on the payment records
 * that they were sent, so page refreshes and webhook retries do not repeat them.
 * The webhook passes strict, so a failed email makes Stripe try again later.
 * The confirmation page does not, so the customer still sees their paid order.
 */
export async function loadStripeOrder(
  sessionId: string,
  { sendEmails, strict = false }: { sendEmails: boolean; strict?: boolean },
): Promise<{ order: Order; paid: boolean } | null> {
  const stripe = getStripe();
  const session = await stripe.checkout.sessions.retrieve(sessionId, { expand: ["payment_intent"] });
  const order = unpackOrder(session.metadata);
  if (!order) return null;

  const paid = session.payment_status === "paid" || session.payment_status === "no_payment_required";
  const payment = session.payment_intent;

  if (paid && sendEmails && payment && typeof payment !== "string" && payment.metadata.order_emails !== "sent") {
    try {
      await sendOrderEmails(order);
      await stripe.paymentIntents.update(payment.id, { metadata: { order_emails: "sent" } });
    } catch (error) {
      if (strict) throw error;
      console.error(`Order ${order.number}: paid by card but the order email step failed.`, error);
    }
  }
  return { order, paid };
}
