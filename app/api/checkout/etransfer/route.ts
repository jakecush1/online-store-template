import { etransferInstructions, sendOrderEmails } from "@/lib/email";
import { buildOrder } from "@/lib/orders";
import { etransferConfigured } from "@/lib/payments";
import { errorResponse, readJson } from "@/lib/respond";

// Interac e-Transfer: nothing is charged online. The order is emailed to the
// shop and the customer gets instructions for sending the transfer.
export async function POST(request: Request) {
  if (!etransferConfigured()) {
    return Response.json({ error: "e-Transfer is not set up yet." }, { status: 503 });
  }
  try {
    const order = buildOrder("etransfer", await readJson(request));
    // If this email fails the order would be lost, so the error is shown to the customer.
    await sendOrderEmails(order);
    return Response.json({ order, instructions: etransferInstructions(order) });
  } catch (error) {
    return errorResponse(error, "We could not place your order. Please try again, or email us and we will take it by hand.");
  }
}
