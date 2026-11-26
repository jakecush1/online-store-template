import { buildOrder } from "@/lib/orders";
import { stripeConfigured } from "@/lib/payments";
import { errorResponse, readJson } from "@/lib/respond";
import { createStripeCheckout } from "@/lib/stripe";

// Card, Apple Pay and Google Pay: returns the Stripe Checkout URL to send the customer to.
export async function POST(request: Request) {
  if (!stripeConfigured()) {
    return Response.json({ error: "Card payments are not set up yet." }, { status: 503 });
  }
  try {
    const order = buildOrder("card", await readJson(request));
    const url = await createStripeCheckout(order, new URL(request.url).origin);
    return Response.json({ url });
  } catch (error) {
    return errorResponse(error, "We could not start the card payment. Please try again or choose another method.");
  }
}
