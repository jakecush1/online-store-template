import { paymentOptions } from "@/lib/payments";
import { parseCartItems, parseDestination, priceCart } from "@/lib/pricing";
import { errorResponse, readJson } from "@/lib/respond";

// Prices the cart for the checkout page: line totals, shipping and tax for the
// chosen destination, plus which payment methods are switched on.
export async function POST(request: Request) {
  const methods = paymentOptions();
  try {
    const body = (await readJson(request)) as { items?: unknown; destination?: unknown } | null;
    const quote = priceCart(parseCartItems(body?.items), parseDestination(body?.destination));
    return Response.json({ quote, methods });
  } catch (error) {
    const response = errorResponse(error, "We could not price your cart. Please try again.");
    return Response.json({ ...(await response.json()), methods }, { status: response.status });
  }
}
