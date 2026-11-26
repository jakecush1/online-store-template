import { buildOrder } from "@/lib/orders";
import { paypalConfigured } from "@/lib/payments";
import { createPayPalCheckout } from "@/lib/paypal";
import { errorResponse, readJson } from "@/lib/respond";

// PayPal: returns the PayPal approval page to send the customer to.
export async function POST(request: Request) {
  if (!paypalConfigured()) {
    return Response.json({ error: "PayPal is not set up yet." }, { status: 503 });
  }
  try {
    const order = buildOrder("paypal", await readJson(request));
    const url = await createPayPalCheckout(order, new URL(request.url).origin);
    return Response.json({ url });
  } catch (error) {
    return errorResponse(error, "We could not start the PayPal payment. Please try again or choose another method.");
  }
}
