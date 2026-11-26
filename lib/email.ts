import "server-only";
import { countryName } from "./countries";
import { formatMoney } from "./money";
import { site, siteUrl } from "./site";
import { METHOD_LABELS, type Order } from "./types";

// Order emails, sent through Resend (free tier: 3,000 emails a month).
// Every order produces two emails: one to you, one to the customer.
// Without RESEND_API_KEY the emails are printed in the terminal instead,
// which is handy while developing.

export function emailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY);
}

function ownerAddress(): string {
  return process.env.ORDER_NOTIFY_TO || site.email;
}

function fromAddress(): string {
  // onboarding@resend.dev works before you verify a domain, but Resend will
  // only deliver it to your own account's address.
  return process.env.ORDER_EMAIL_FROM || `${site.name} <onboarding@resend.dev>`;
}

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function addressLines(order: Order): string[] {
  const { address } = order;
  if (!address) return [order.quote.digitalOnly ? "By email" : site.shipping.pickup.label];
  return [
    order.customer.name,
    address.line1,
    address.line2,
    [address.city, address.province, address.postalCode].filter(Boolean).join(", "),
    countryName(address.country),
  ].filter(Boolean);
}

export function etransferInstructions(order: Order): string[] {
  const { etransfer } = site.payments;
  return [
    `Send an Interac e-Transfer for ${formatMoney(order.quote.total)} to ${etransfer.email}.`,
    `Put your order number, ${order.number}, in the message.`,
    etransfer.note,
    `We start on your order as soon as the transfer arrives. Orders not paid within ${etransfer.holdDays} days are cancelled.`,
  ].filter(Boolean);
}

type Audience = "owner" | "customer";

function intro(order: Order, audience: Audience): string {
  if (audience === "owner") {
    return order.method === "etransfer"
      ? `New order from ${order.customer.name}. Payment is by e-Transfer, so wait for the transfer before starting.`
      : `New order from ${order.customer.name}, paid by ${METHOD_LABELS[order.method]}.`;
  }
  return order.method === "etransfer"
    ? `Thanks, ${order.customer.name}. Your order is reserved. Here is how to pay:`
    : `Thanks, ${order.customer.name}. Your payment went through and your order is in our queue.`;
}

function renderText(order: Order, audience: Audience): string {
  const { quote } = order;
  const out: string[] = [intro(order, audience), ""];

  if (audience === "customer" && order.method === "etransfer") {
    etransferInstructions(order).forEach((step, index) => out.push(`${index + 1}. ${step}`));
    out.push("");
  }

  out.push(`Order ${order.number}`, "");
  for (const item of quote.lines) {
    out.push(`${item.qty} x ${item.name}${item.variant ? ` (${item.variant})` : ""}  ${formatMoney(item.total)}`);
    out.push(`    ${item.leadTime}`);
  }
  out.push("");
  out.push(`Subtotal: ${formatMoney(quote.subtotal)}`);
  out.push(`${quote.shipping.label}: ${quote.shipping.amount ? formatMoney(quote.shipping.amount) : "Free"}`);
  if (quote.tax.amount) out.push(`${quote.tax.label}: ${formatMoney(quote.tax.amount)}`);
  out.push(`Total: ${formatMoney(quote.total)} ${quote.currency}`);
  out.push(`Payment: ${METHOD_LABELS[order.method]}`);
  out.push("", order.address ? "Ship to:" : "Delivery:", ...addressLines(order));
  if (audience === "owner") {
    out.push("", `Email: ${order.customer.email}`);
    if (order.customer.phone) out.push(`Phone: ${order.customer.phone}`);
  }
  if (order.notes) out.push("", "Order notes:", order.notes);
  if (audience === "customer") {
    out.push("", `Questions? Just reply to this email or write to ${site.email}.`, "", site.name, siteUrl());
  }
  return out.join("\n");
}

function renderHtml(order: Order, audience: Audience): string {
  const { quote } = order;
  const cell = "padding:8px 0;border-bottom:1px solid #e2d9cb;vertical-align:top;";
  const rows = quote.lines
    .map(
      (item) => `<tr>
        <td style="${cell}">${item.qty} &times; ${escapeHtml(item.name)}${
          item.variant ? `<br><span style="color:#6e665c;">${escapeHtml(item.variant)}</span>` : ""
        }<br><span style="color:#6e665c;font-size:13px;">${escapeHtml(item.leadTime)}</span></td>
        <td style="${cell}text-align:right;white-space:nowrap;">${formatMoney(item.total)}</td>
      </tr>`,
    )
    .join("");

  const totalRow = (label: string, value: string, bold = false) =>
    `<tr><td style="padding:4px 0;${bold ? "font-weight:bold;" : ""}">${escapeHtml(label)}</td>
     <td style="padding:4px 0;text-align:right;${bold ? "font-weight:bold;" : ""}">${escapeHtml(value)}</td></tr>`;

  const instructions =
    audience === "customer" && order.method === "etransfer"
      ? `<div style="background:#f1ebe1;padding:16px 20px;margin:0 0 24px;">
           <strong>How to pay by Interac e-Transfer</strong>
           <ol style="margin:8px 0 0;padding-left:20px;">${etransferInstructions(order)
             .map((step) => `<li style="margin:4px 0;">${escapeHtml(step)}</li>`)
             .join("")}</ol>
         </div>`
      : "";

  const contact =
    audience === "owner"
      ? `<p style="margin:16px 0 0;"><strong>Customer</strong><br>
           <a href="mailto:${escapeHtml(order.customer.email)}">${escapeHtml(order.customer.email)}</a>
           ${order.customer.phone ? `<br>${escapeHtml(order.customer.phone)}` : ""}</p>`
      : "";

  const notes = order.notes
    ? `<p style="margin:16px 0 0;"><strong>Order notes</strong><br>${escapeHtml(order.notes).replaceAll("\n", "<br>")}</p>`
    : "";

  const footer =
    audience === "customer"
      ? `<p style="margin:24px 0 0;color:#6e665c;">Questions? Just reply to this email.<br>
           <a href="${siteUrl()}" style="color:#26392f;">${escapeHtml(site.name)}</a></p>`
      : "";

  return `<!doctype html><html><body style="margin:0;background:#faf7f2;">
  <div style="max-width:560px;margin:0 auto;padding:32px 20px;font-family:Helvetica,Arial,sans-serif;font-size:15px;line-height:1.5;color:#24211d;">
    <p style="font-size:20px;margin:0 0 4px;font-family:Georgia,serif;">${escapeHtml(site.name)}</p>
    <p style="margin:0 0 24px;color:#6e665c;">Order ${escapeHtml(order.number)}</p>
    <p style="margin:0 0 24px;">${escapeHtml(intro(order, audience))}</p>
    ${instructions}
    <table style="width:100%;border-collapse:collapse;">${rows}</table>
    <table style="width:100%;border-collapse:collapse;margin-top:12px;">
      ${totalRow("Subtotal", formatMoney(quote.subtotal))}
      ${totalRow(quote.shipping.label, quote.shipping.amount ? formatMoney(quote.shipping.amount) : "Free")}
      ${quote.tax.amount ? totalRow(quote.tax.label, formatMoney(quote.tax.amount)) : ""}
      ${totalRow("Total", `${formatMoney(quote.total)} ${quote.currency}`, true)}
      ${totalRow("Payment", METHOD_LABELS[order.method])}
    </table>
    <p style="margin:24px 0 0;"><strong>${order.address ? "Ship to" : "Delivery"}</strong><br>${addressLines(order)
      .map(escapeHtml)
      .join("<br>")}</p>
    ${contact}${notes}${footer}
  </div></body></html>`;
}

async function send(message: { to: string; replyTo: string; subject: string; html: string; text: string }) {
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: fromAddress(),
      to: [message.to],
      reply_to: message.replyTo,
      subject: message.subject,
      html: message.html,
      text: message.text,
    }),
  });
  if (!response.ok) {
    throw new Error(`Resend rejected the email (${response.status}): ${await response.text()}`);
  }
}

/**
 * Email the order to the shop and a confirmation to the customer.
 * Throws if the shop's copy cannot be sent, because that copy IS the order record.
 */
export async function sendOrderEmails(order: Order): Promise<void> {
  const ownerSubject = `New order ${order.number}: ${formatMoney(order.quote.total)} by ${METHOD_LABELS[order.method]}`;
  const customerSubject =
    order.method === "etransfer"
      ? `Your ${site.name} order ${order.number}: how to pay`
      : `Your ${site.name} order ${order.number}`;

  if (!emailConfigured()) {
    console.log(
      [
        "",
        "--- RESEND_API_KEY is not set, so these order emails were not sent ---",
        `To: ${ownerAddress()}`,
        `Subject: ${ownerSubject}`,
        "",
        renderText(order, "owner"),
        "",
        `To: ${order.customer.email}`,
        `Subject: ${customerSubject}`,
        "",
        renderText(order, "customer"),
        "----------------------------------------------------------------------",
        "",
      ].join("\n"),
    );
    return;
  }

  await send({
    to: ownerAddress(),
    replyTo: order.customer.email,
    subject: ownerSubject,
    html: renderHtml(order, "owner"),
    text: renderText(order, "owner"),
  });

  try {
    await send({
      to: order.customer.email,
      replyTo: ownerAddress(),
      subject: customerSubject,
      html: renderHtml(order, "customer"),
      text: renderText(order, "customer"),
    });
  } catch (error) {
    // The shop already has the order, so do not fail the checkout over this.
    console.error(`Order ${order.number}: customer confirmation email failed.`, error);
  }
}
