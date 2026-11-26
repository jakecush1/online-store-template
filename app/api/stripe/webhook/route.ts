import { getStripe, loadStripeOrder } from "@/lib/stripe";

// Stripe calls this when a payment completes, so the order email is sent even
// if the customer closes the tab before returning to the site.
// Set it up in Stripe: Developers > Webhooks > Add endpoint
//   URL:    https://your-domain/api/stripe/webhook
//   Events: checkout.session.completed, checkout.session.async_payment_succeeded
// then copy the signing secret into STRIPE_WEBHOOK_SECRET.
export async function POST(request: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const signature = request.headers.get("stripe-signature");
  if (!secret || !process.env.STRIPE_SECRET_KEY || !signature) {
    return Response.json({ error: "Webhook is not configured." }, { status: 400 });
  }

  let event;
  try {
    // The signature is checked against the raw, unparsed body.
    event = getStripe().webhooks.constructEvent(await request.text(), signature, secret);
  } catch {
    return Response.json({ error: "Invalid signature." }, { status: 400 });
  }

  if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
    try {
      await loadStripeOrder(event.data.object.id, { sendEmails: true, strict: true });
    } catch (error) {
      // A 500 tells Stripe to try again later.
      console.error("Stripe webhook: could not process the order.", error);
      return Response.json({ error: "Could not process the order." }, { status: 500 });
    }
  }
  return Response.json({ received: true });
}
