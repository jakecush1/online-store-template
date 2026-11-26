import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { ClearCart } from "@/components/ClearCart";
import { OrderConfirmation } from "@/components/OrderConfirmation";
import { OrderLoading, OrderMessage } from "@/components/OrderMessage";
import { stripeConfigured } from "@/lib/payments";
import { loadStripeOrder, stripeWebhookConfigured } from "@/lib/stripe";

export const metadata: Metadata = { title: "Order confirmed", robots: { index: false } };

// Stripe sends the customer here after paying by card, Apple Pay or Google Pay.
export default function StripeReturnPage({ searchParams }: PageProps<"/order/stripe">) {
  return (
    <div className="container-page pt-12 md:pt-16">
      <Suspense fallback={<OrderLoading />}>
        <StripeResult searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function StripeResult({ searchParams }: Pick<PageProps<"/order/stripe">, "searchParams">) {
  // Payment lookups must run for each visit, never ahead of time.
  await connection();
  const { session_id: sessionId } = await searchParams;

  if (typeof sessionId !== "string" || !sessionId.startsWith("cs_") || !stripeConfigured()) {
    return <OrderMessage title="We could not find that order" text="This link does not match a payment." />;
  }

  let result;
  try {
    // If a webhook is set up it sends the order emails; otherwise this page does.
    result = await loadStripeOrder(sessionId, { sendEmails: !stripeWebhookConfigured() });
  } catch (error) {
    console.error("Could not load the Stripe order.", error);
    return (
      <OrderMessage
        title="We could not load your order"
        text="If you completed the payment, it went through and we have your order. Refresh this page to try again."
        showCheckoutLink={false}
      />
    );
  }

  if (!result) {
    return <OrderMessage title="We could not find that order" text="This link does not match a payment." />;
  }
  if (!result.paid) {
    return (
      <OrderMessage
        title="Payment not finished"
        text={`Order ${result.order.number} has not been paid yet. If your bank is still processing it, we will email you as soon as it clears.`}
      />
    );
  }

  return (
    <>
      <ClearCart />
      <OrderConfirmation order={result.order} />
    </>
  );
}
