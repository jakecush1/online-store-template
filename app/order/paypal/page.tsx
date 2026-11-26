import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { ClearCart } from "@/components/ClearCart";
import { OrderConfirmation } from "@/components/OrderConfirmation";
import { OrderLoading, OrderMessage } from "@/components/OrderMessage";
import { paypalConfigured } from "@/lib/payments";
import { completePayPalCheckout } from "@/lib/paypal";

export const metadata: Metadata = { title: "Order confirmed", robots: { index: false } };

// PayPal sends the customer here after they approve the payment. The payment
// is captured (the money is actually taken) when this page loads.
export default function PayPalReturnPage({ searchParams }: PageProps<"/order/paypal">) {
  return (
    <div className="container-page pt-12 md:pt-16">
      <Suspense fallback={<OrderLoading />}>
        <PayPalResult searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function PayPalResult({ searchParams }: Pick<PageProps<"/order/paypal">, "searchParams">) {
  // Payment lookups must run for each visit, never ahead of time.
  await connection();
  const { o: sealedOrder, token: paypalOrderId } = await searchParams;

  if (!paypalConfigured()) {
    return <OrderMessage title="PayPal is not set up" text="This store cannot take PayPal payments yet." />;
  }

  let result;
  try {
    result = await completePayPalCheckout(
      typeof sealedOrder === "string" ? sealedOrder : undefined,
      typeof paypalOrderId === "string" ? paypalOrderId : undefined,
    );
  } catch (error) {
    console.error("Could not complete the PayPal order.", error);
    return (
      <OrderMessage
        title="We could not confirm your payment"
        text="Something went wrong while talking to PayPal. Refresh this page to try again. You will not be charged twice."
        showCheckoutLink={false}
      />
    );
  }

  if (result.status === "failed") {
    return <OrderMessage title="Payment not completed" text={result.message} />;
  }

  return (
    <>
      <ClearCart />
      <OrderConfirmation order={result.order} />
    </>
  );
}
