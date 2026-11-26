import "server-only";
import { emailConfigured } from "./email";
import { site } from "./site";
import type { PaymentMethod } from "./types";

// Each payment method switches itself on when its keys are present in the
// environment (.env.local on your computer, Project Settings on Vercel).

export type PaymentOption = {
  id: PaymentMethod;
  enabled: boolean;
  /** Shown under the option. Explains what is missing, or that it is in test mode. */
  hint: string | null;
};

export function stripeConfigured(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY);
}

export function paypalConfigured(): boolean {
  return Boolean(process.env.PAYPAL_CLIENT_ID && process.env.PAYPAL_CLIENT_SECRET);
}

/**
 * e-Transfer orders exist only as the email sent to the shop, so on the live
 * site this method stays off until email is set up. In development the emails
 * are printed in the terminal instead.
 */
export function etransferConfigured(): boolean {
  const { etransfer } = site.payments;
  if (!etransfer.enabled || !etransfer.email) return false;
  return emailConfigured() || process.env.NODE_ENV !== "production";
}

export function paymentOptions(): PaymentOption[] {
  const live = process.env.NODE_ENV === "production";
  const options: PaymentOption[] = [
    {
      id: "card",
      enabled: stripeConfigured(),
      hint: stripeConfigured() ? null : "Not set up yet: add STRIPE_SECRET_KEY to .env.local.",
    },
    {
      id: "paypal",
      enabled: paypalConfigured(),
      hint: paypalConfigured()
        ? null
        : "Not set up yet: add PAYPAL_CLIENT_ID and PAYPAL_CLIENT_SECRET to .env.local.",
    },
    {
      id: "etransfer",
      enabled: etransferConfigured(),
      hint: !etransferConfigured()
        ? "Not set up yet: needs an e-Transfer email in content/site.json and RESEND_API_KEY."
        : emailConfigured()
          ? null
          : "Test mode: order emails print in the terminal until RESEND_API_KEY is set.",
    },
  ];
  // Customers on the live site only see what actually works.
  return live ? options.filter((option) => option.enabled).map((option) => ({ ...option, hint: null })) : options;
}
