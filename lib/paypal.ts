import "server-only";
import { sendOrderEmails } from "./email";
import { toDecimalString } from "./money";
import { CheckoutError } from "./pricing";
import { site } from "./site";
import { openOrder, sealOrder } from "./token";
import type { Order } from "./types";
import { basePath } from "./base";

// PayPal, using its redirect flow: we create a PayPal order, send the customer
// to PayPal to approve it, and capture the money when PayPal sends them back.
// No monthly fee; PayPal keeps a percentage of each payment.

const MAX_RETURN_URL = 3800; // PayPal accepts return URLs up to 4,000 characters.

function apiBase(): string {
  return process.env.PAYPAL_ENV === "live"
    ? "https://api-m.paypal.com"
    : "https://api-m.sandbox.paypal.com";
}

type PayPalIssue = { issue?: string; field?: string; description?: string };
type PayPalError = { name?: string; message?: string; details?: PayPalIssue[] };
type PayPalMoney = { currency_code: string; value: string };
type PayPalOrder = {
  id: string;
  status: string;
  links?: { href: string; rel: string }[];
  purchase_units?: { invoice_id?: string; amount?: PayPalMoney }[];
};

class PayPalApiError extends Error {
  constructor(
    readonly status: number,
    readonly body: PayPalError,
  ) {
    super(`PayPal ${status}: ${body.name ?? "error"} ${JSON.stringify(body.details ?? body.message ?? "")}`);
    this.name = "PayPalApiError";
  }

  has(issue: string): boolean {
    return this.body.details?.some((detail) => detail.issue === issue) ?? false;
  }

  mentions(text: string): boolean {
    return this.body.details?.some((detail) => `${detail.field} ${detail.issue}`.toLowerCase().includes(text)) ?? false;
  }
}

async function accessToken(): Promise<string> {
  const id = process.env.PAYPAL_CLIENT_ID;
  const secret = process.env.PAYPAL_CLIENT_SECRET;
  if (!id || !secret) throw new Error("PAYPAL_CLIENT_ID and PAYPAL_CLIENT_SECRET are not set.");

  const response = await fetch(`${apiBase()}/v1/oauth2/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${Buffer.from(`${id}:${secret}`).toString("base64")}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error(`PayPal sign-in failed (${response.status}). Check the keys and PAYPAL_ENV.`);
  }
  const data = (await response.json()) as { access_token: string };
  return data.access_token;
}

async function paypal<T>(method: "GET" | "POST", path: string, body?: unknown): Promise<T> {
  const response = await fetch(`${apiBase()}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${await accessToken()}`,
      "Content-Type": "application/json",
      Prefer: "return=representation",
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
  });
  const data: unknown = await response.json().catch(() => ({}));
  if (!response.ok) throw new PayPalApiError(response.status, data as PayPalError);
  return data as T;
}

function orderPayload(order: Order, returnUrl: string, cancelUrl: string, includeAddress: boolean) {
  const { quote } = order;
  const money = (cents: number): PayPalMoney => ({
    currency_code: quote.currency,
    value: toDecimalString(cents),
  });
  const sendAddress = includeAddress && order.address !== null;

  return {
    intent: "CAPTURE",
    purchase_units: [
      {
        invoice_id: order.number,
        custom_id: order.number,
        description: `${site.name} order ${order.number}`.slice(0, 127),
        amount: {
          ...money(quote.total),
          breakdown: {
            item_total: money(quote.subtotal),
            shipping: money(quote.shipping.amount),
            tax_total: money(quote.tax.amount),
          },
        },
        items: quote.lines.map((line) => ({
          name: (line.variant ? `${line.name} (${line.variant})` : line.name).slice(0, 127),
          quantity: String(line.qty),
          unit_amount: money(line.unitPrice),
        })),
        ...(sendAddress && order.address
          ? {
              shipping: {
                name: { full_name: order.customer.name },
                address: {
                  address_line_1: order.address.line1,
                  address_line_2: order.address.line2 || undefined,
                  admin_area_2: order.address.city,
                  admin_area_1: order.address.province || undefined,
                  postal_code: order.address.postalCode || undefined,
                  country_code: order.address.country,
                },
              },
            }
          : {}),
      },
    ],
    payment_source: {
      paypal: {
        experience_context: {
          brand_name: site.name.slice(0, 127),
          user_action: "PAY_NOW",
          shipping_preference: sendAddress ? "SET_PROVIDED_ADDRESS" : "NO_SHIPPING",
          return_url: returnUrl,
          cancel_url: cancelUrl,
        },
      },
    },
  };
}

/** Create a PayPal order and return the PayPal page to send the customer to. */
export async function createPayPalCheckout(order: Order, origin: string): Promise<string> {
  // The order itself travels (encrypted) in the return link, so nothing is stored.
  const returnUrl = `${origin}${basePath}/order/paypal?o=${sealOrder(order)}`;
  if (returnUrl.length > MAX_RETURN_URL) {
    throw new CheckoutError("This order is too large for PayPal checkout. Please pay by card or split it in two.");
  }
  const cancelUrl = `${origin}${basePath}/checkout`;

  let created: PayPalOrder;
  try {
    created = await paypal<PayPalOrder>("POST", "/v2/checkout/orders", orderPayload(order, returnUrl, cancelUrl, true));
  } catch (error) {
    // PayPal is strict about address formats in some countries. If it refuses
    // the address, retry without it; the shop still gets it in the order email.
    if (!(error instanceof PayPalApiError) || !order.address || !error.mentions("shipping")) throw error;
    created = await paypal<PayPalOrder>("POST", "/v2/checkout/orders", orderPayload(order, returnUrl, cancelUrl, false));
  }

  const approve = created.links?.find((link) => link.rel === "payer-action" || link.rel === "approve");
  if (!approve) throw new Error("PayPal did not return an approval link.");
  return approve.href;
}

export type PayPalResult =
  | { status: "paid"; order: Order }
  | { status: "failed"; message: string };

/**
 * Called when PayPal sends the customer back. Checks that the PayPal order
 * matches ours, takes the payment, and emails the order (first time only).
 */
export async function completePayPalCheckout(
  sealedOrder: string | undefined,
  paypalOrderId: string | undefined,
): Promise<PayPalResult> {
  const order = openOrder(sealedOrder);
  if (!order || !paypalOrderId || !/^[A-Za-z0-9-]{8,40}$/.test(paypalOrderId)) {
    return { status: "failed", message: "We could not match this payment to an order. You have not been charged." };
  }

  const remote = await paypal<PayPalOrder>("GET", `/v2/checkout/orders/${paypalOrderId}`);
  const unit = remote.purchase_units?.[0];
  if (
    unit?.invoice_id !== order.number ||
    Math.round(Number(unit.amount?.value) * 100) !== order.quote.total ||
    unit.amount?.currency_code !== order.quote.currency
  ) {
    return { status: "failed", message: "This payment does not match the order. You have not been charged." };
  }

  // Already captured: the customer refreshed the page. Show the order, send nothing.
  if (remote.status === "COMPLETED") return { status: "paid", order };
  if (remote.status !== "APPROVED") {
    return { status: "failed", message: "The PayPal payment was not approved, so you have not been charged." };
  }

  try {
    const captured = await paypal<PayPalOrder>("POST", `/v2/checkout/orders/${paypalOrderId}/capture`, {});
    if (captured.status !== "COMPLETED") {
      return {
        status: "failed",
        message: `PayPal has not finished this payment yet. Please email ${site.email} with order number ${order.number}.`,
      };
    }
  } catch (error) {
    if (error instanceof PayPalApiError && error.has("ORDER_ALREADY_CAPTURED")) {
      return { status: "paid", order };
    }
    if (error instanceof PayPalApiError && error.has("INSTRUMENT_DECLINED")) {
      return { status: "failed", message: "PayPal declined that payment method. You have not been charged." };
    }
    throw error;
  }

  try {
    await sendOrderEmails(order);
  } catch (error) {
    // The money has been taken, so the customer must still see a confirmation.
    // The payment, items and order number are all in your PayPal account.
    console.error(`Order ${order.number}: paid by PayPal but the order email failed.`, error);
  }
  return { status: "paid", order };
}
