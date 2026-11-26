"use client";

import { useMemo, useSyncExternalStore } from "react";
import { useHydrated } from "@/lib/cart-store";
import type { Order } from "@/lib/types";
import { LAST_ORDER_KEY } from "./CheckoutForm";
import { ClearCart } from "./ClearCart";
import { OrderConfirmation } from "./OrderConfirmation";
import { OrderLoading, OrderMessage } from "./OrderMessage";

const subscribeToNothing = () => () => {};

// The e-Transfer order was placed a moment ago on the checkout page, which
// left a copy in this browser tab. The same details are in the customer's email.
export function EtransferConfirmation() {
  const hydrated = useHydrated();
  const saved = useSyncExternalStore(
    subscribeToNothing,
    () => window.sessionStorage.getItem(LAST_ORDER_KEY),
    () => null,
  );

  const placed = useMemo(() => {
    try {
      const data = JSON.parse(saved ?? "null") as { order?: Order; instructions?: string[] } | null;
      return data?.order && Array.isArray(data.instructions) ? { order: data.order, instructions: data.instructions } : null;
    } catch {
      return null;
    }
  }, [saved]);

  if (!hydrated) return <OrderLoading />;
  if (!placed) {
    return (
      <OrderMessage
        title="No recent order here"
        text="If you just placed an order, the details and payment instructions are in your email."
        showCheckoutLink={false}
      />
    );
  }

  return (
    <>
      <ClearCart />
      <OrderConfirmation order={placed.order} instructions={placed.instructions} />
    </>
  );
}
