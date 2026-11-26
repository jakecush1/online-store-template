import "server-only";
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { deflateRawSync, inflateRawSync } from "node:zlib";
import type { Order } from "./types";

// Two small helpers that let an order ride along with a payment, so the store
// needs no database:
//
//   packOrder / unpackOrder  - compresses an order into text chunks that fit
//                              in Stripe's metadata fields.
//   sealOrder / openOrder    - compresses AND encrypts an order so it can sit in
//                              the link PayPal sends the customer back to. The
//                              customer cannot read or change it.

const CHUNK = 480; // Stripe allows 500 characters per metadata value.
const MAX_CHUNKS = 40; // Stripe allows 50 metadata keys in total.

function isOrder(value: unknown): value is Order {
  if (typeof value !== "object" || value === null) return false;
  const order = value as Partial<Order>;
  return (
    typeof order.number === "string" &&
    typeof order.customer?.email === "string" &&
    Array.isArray(order.quote?.lines) &&
    typeof order.quote?.total === "number"
  );
}

export function packOrder(order: Order): Record<string, string> {
  const text = deflateRawSync(Buffer.from(JSON.stringify(order), "utf8")).toString("base64url");
  const parts = Math.ceil(text.length / CHUNK);
  if (parts > MAX_CHUNKS) throw new Error("Order is too large to attach to the payment.");
  const metadata: Record<string, string> = { order_parts: String(parts) };
  for (let i = 0; i < parts; i += 1) {
    metadata[`order_${i}`] = text.slice(i * CHUNK, (i + 1) * CHUNK);
  }
  return metadata;
}

export function unpackOrder(metadata: Record<string, string> | null | undefined): Order | null {
  const parts = Number(metadata?.order_parts);
  if (!metadata || !Number.isInteger(parts) || parts < 1 || parts > MAX_CHUNKS) return null;
  try {
    let text = "";
    for (let i = 0; i < parts; i += 1) text += metadata[`order_${i}`] ?? "";
    const order: unknown = JSON.parse(inflateRawSync(Buffer.from(text, "base64url")).toString("utf8"));
    return isOrder(order) ? order : null;
  } catch {
    return null;
  }
}

function sealingKey(): Buffer {
  const secret = process.env.ORDER_TOKEN_SECRET || process.env.PAYPAL_CLIENT_SECRET;
  if (!secret) throw new Error("Set PAYPAL_CLIENT_SECRET (or ORDER_TOKEN_SECRET) to seal orders.");
  return createHash("sha256").update(`order-token:${secret}`).digest();
}

/** Encrypt an order (AES-256-GCM) into a URL-safe string. */
export function sealOrder(order: Order): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", sealingKey(), iv);
  const body = Buffer.concat([
    cipher.update(deflateRawSync(Buffer.from(JSON.stringify(order), "utf8"))),
    cipher.final(),
  ]);
  return Buffer.concat([iv, cipher.getAuthTag(), body]).toString("base64url");
}

/** Reverse of sealOrder. Returns null if the token is missing, altered or unreadable. */
export function openOrder(token: string | undefined): Order | null {
  if (!token) return null;
  try {
    const raw = Buffer.from(token, "base64url");
    const decipher = createDecipheriv("aes-256-gcm", sealingKey(), raw.subarray(0, 12));
    decipher.setAuthTag(raw.subarray(12, 28));
    const body = Buffer.concat([decipher.update(raw.subarray(28)), decipher.final()]);
    const order: unknown = JSON.parse(inflateRawSync(body).toString("utf8"));
    return isOrder(order) ? order : null;
  } catch {
    return null;
  }
}
