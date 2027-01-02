import type { OrderDoc } from "@/models/Order";

interface ResendEmailPayload {
  from: string;
  to: string[];
  subject: string;
  html: string;
  text: string;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function formatPkr(amount: number): string {
  return `PKR ${amount.toLocaleString("en-PK")}`;
}

function buildOrderText(order: OrderDoc): string {
  const items = order.items
    .map(
      (item) =>
        `- ${item.name} (${item.colorName}, ${item.size}) × ${item.qty} — ${formatPkr(
          item.pricePkr * item.qty
        )}`
    )
    .join("\n");

  return [
    `New Soot & Co. order ${order.orderNumber}`,
    `Customer: ${order.customer.name}`,
    `Phone: ${order.customer.phone}`,
    `City: ${order.customer.city}`,
    `Address: ${order.customer.address}`,
    order.customer.email ? `Email: ${order.customer.email}` : null,
    `Payment: ${order.payment.method} — ${formatPkr(order.payment.totalPkr)}`,
    "",
    items,
  ]
    .filter(Boolean)
    .join("\n");
}

function buildResendPayload(order: OrderDoc): ResendEmailPayload {
  const text = buildOrderText(order);
  const safeOrderNumber = escapeHtml(order.orderNumber);
  const safeText = escapeHtml(text).replaceAll("\n", "<br />");

  return {
    from: process.env.ORDER_NOTIFICATION_FROM ?? "Soot & Co. <orders@sootandco.pk>",
    to: (process.env.ORDER_NOTIFICATION_EMAIL ?? "")
      .split(",")
      .map((email) => email.trim())
      .filter(Boolean),
    subject: `New order ${order.orderNumber} — ${formatPkr(order.payment.totalPkr)}`,
    text,
    html: `<h2>New Soot &amp; Co. order</h2><p><strong>${safeOrderNumber}</strong></p><p>${safeText}</p>`,
  };
}

async function sendResendEmail(order: OrderDoc): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  const payload = buildResendPayload(order);
  if (!apiKey || payload.to.length === 0) {
    console.info(
      `[notifications] Resend skipped for ${order.orderNumber}: ${
        !apiKey
          ? "RESEND_API_KEY is not set"
          : "ORDER_NOTIFICATION_EMAIL has no recipients"
      }`
    );
    return;
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    signal: AbortSignal.timeout(10_000),
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const body = await response.text().catch(() => "");
    throw new Error(`Resend email failed (${response.status}): ${body}`);
  }
}

async function sendWhatsAppWebhook(order: OrderDoc): Promise<void> {
  const webhookUrl = process.env.WHATSAPP_ORDER_WEBHOOK_URL;
  if (!webhookUrl) {
    console.info(
      `[notifications] WhatsApp webhook skipped for ${order.orderNumber}: WHATSAPP_ORDER_WEBHOOK_URL is not set`
    );
    return;
  }

  const response = await fetch(webhookUrl, {
    method: "POST",
    signal: AbortSignal.timeout(10_000),
    headers: {
      "Content-Type": "application/json",
      ...(process.env.WHATSAPP_ORDER_WEBHOOK_TOKEN
        ? { Authorization: `Bearer ${process.env.WHATSAPP_ORDER_WEBHOOK_TOKEN}` }
        : {}),
    },
    body: JSON.stringify({
      event: "order.created",
      orderNumber: order.orderNumber,
      customer: order.customer,
      payment: order.payment,
      items: order.items,
      message: buildOrderText(order),
    }),
  });

  if (!response.ok) {
    const body = await response.text().catch(() => "");
    throw new Error(`WhatsApp webhook failed (${response.status}): ${body}`);
  }
}

export async function sendOrderNotifications(order: OrderDoc): Promise<void> {
  const results = await Promise.allSettled([
    sendResendEmail(order),
    sendWhatsAppWebhook(order),
  ]);

  for (const result of results) {
    if (result.status === "rejected") {
      console.error("[notifications] Post-order notification failed:", result.reason);
    }
  }
}
