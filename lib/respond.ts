import "server-only";
import { CheckoutError } from "./pricing";

// Small helpers shared by the API routes in app/api.

export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

/** Customer-facing problems become a 400 with their message; anything else is logged and hidden. */
export function errorResponse(error: unknown, fallback: string): Response {
  if (error instanceof CheckoutError) {
    return Response.json({ error: error.message }, { status: 400 });
  }
  console.error(error);
  return Response.json({ error: fallback }, { status: 500 });
}
