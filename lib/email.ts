import { LINKS } from "@/lib/constants";
import type { OrderDoc } from "@/models/Order";

export interface SendEmailResult {
  sent: boolean;
  skipped?: boolean;
  id?: string;
  error?: string;
}

const PAYMENT_METHOD_LABELS: Record<string, string> = {
  COD: "COD",
  BANK_TRANSFER: "Bank Transfer",
  EASYPAISA: "Easypaisa",
  JAZZCASH: "JazzCash",
};

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function formatPkr(amount: number): string {
  return `PKR ${Math.round(amount).toLocaleString("en-PK")}`;
}

function buildOrderConfirmationHtml(
  order: OrderDoc,
  trackUrl: string,
  whatsappUrl: string
): string {
  const firstName = escapeHtml(order.customer.name.trim().split(/\s+/)[0] ?? "");
  const orderNumber = escapeHtml(order.orderNumber);
  const paymentLabel =
    PAYMENT_METHOD_LABELS[order.payment.method] ?? escapeHtml(order.payment.method);

  const itemRows = order.items
    .map(
      (item) => `
        <tr>
          <td style="padding:12px 0;border-bottom:1px solid #F1ECE3;">
            <span style="font-size:14px;color:#1E2421;">${escapeHtml(item.name)}</span><br />
            <span style="font-size:12px;color:rgba(30,36,33,0.55);">${escapeHtml(
              item.colorName
            )} &middot; ${escapeHtml(item.size)} &times; ${item.qty}</span>
          </td>
          <td align="right" style="padding:12px 0;border-bottom:1px solid #F1ECE3;font-size:14px;color:#1E2421;white-space:nowrap;vertical-align:top;">
            ${formatPkr(item.pricePkr * item.qty)}
          </td>
        </tr>`
    )
    .join("");

  const discountRow =
    order.payment.discountPkr > 0
      ? `
        <tr>
          <td style="padding:4px 0;font-size:13px;color:#1B3B2B;">Prepaid Discount (5%)</td>
          <td align="right" style="padding:4px 0;font-size:13px;color:#1B3B2B;">&minus;${formatPkr(
            order.payment.discountPkr
          )}</td>
        </tr>`
      : "";

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Order Confirmation</title>
</head>
<body style="margin:0;padding:0;background-color:#F9F7F2;font-family:Arial,Helvetica,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#F9F7F2;padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background-color:#ffffff;border:1px solid #B89B72;border-radius:8px;overflow:hidden;">
          <tr>
            <td style="background-color:#1B3B2B;padding:24px;text-align:center;">
              <span style="font-family:Georgia,'Times New Roman',serif;font-size:20px;letter-spacing:4px;color:#F9F7F2;">SOOT &amp; CO.</span>
            </td>
          </tr>
          <tr>
            <td style="padding:28px 28px 8px;">
              <p style="margin:0 0 12px;font-size:15px;color:#1E2421;">Assalam-o-Alaikum ${firstName},</p>
              <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:rgba(30,36,33,0.75);">
                Shukriya for shopping with Soot &amp; Co. Your order has been received and is being prepared for dispatch.
              </p>
              <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 auto;">
                <tr>
                  <td style="border:1px solid #B89B72;border-radius:999px;background-color:#F1ECE3;padding:8px 20px;text-align:center;">
                    <span style="font-size:11px;letter-spacing:2px;color:rgba(30,36,33,0.6);">ORDER ID</span>
                    <span style="font-family:Georgia,'Times New Roman',serif;font-size:18px;color:#1B3B2B;">#${orderNumber}</span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:20px 28px 0;">
              <p style="margin:0 0 4px;font-family:Georgia,'Times New Roman',serif;font-size:18px;color:#1E2421;">Order Summary</p>
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                ${itemRows}
              </table>
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:12px;">
                <tr>
                  <td style="padding:4px 0;font-size:13px;color:rgba(30,36,33,0.7);">Subtotal</td>
                  <td align="right" style="padding:4px 0;font-size:13px;color:#1E2421;">${formatPkr(
                    order.payment.subtotalPkr
                  )}</td>
                </tr>
                ${discountRow}
                <tr>
                  <td style="padding:4px 0;font-size:13px;color:rgba(30,36,33,0.7);">Shipping</td>
                  <td align="right" style="padding:4px 0;font-size:13px;color:#1E2421;">${
                    order.payment.shippingPkr === 0
                      ? "Free"
                      : formatPkr(order.payment.shippingPkr)
                  }</td>
                </tr>
                <tr>
                  <td style="padding:10px 0 0;border-top:1px solid #B89B72;font-family:Georgia,'Times New Roman',serif;font-size:17px;color:#1E2421;">Total</td>
                  <td align="right" style="padding:10px 0 0;border-top:1px solid #B89B72;font-family:Georgia,'Times New Roman',serif;font-size:19px;color:#1B3B2B;">${formatPkr(
                    order.payment.totalPkr
                  )}</td>
                </tr>
              </table>
              <p style="margin:14px 0 0;font-size:13px;color:rgba(30,36,33,0.7);">
                Payment Method: <strong style="color:#1E2421;">${paymentLabel}</strong>
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:20px 28px 0;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid rgba(184,155,114,0.5);border-radius:8px;">
                <tr>
                  <td style="padding:14px 16px;">
                    <p style="margin:0 0 6px;font-size:11px;letter-spacing:2px;color:rgba(30,36,33,0.55);">DELIVERY TO</p>
                    <p style="margin:0;font-size:13px;line-height:1.6;color:rgba(30,36,33,0.8);">
                      ${escapeHtml(order.customer.city)}<br />
                      ${escapeHtml(order.customer.address)}
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td align="center" style="padding:28px;">
              <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 auto;">
                <tr>
                  <td align="center" style="background-color:#1B3B2B;border-radius:6px;">
                    <a href="${trackUrl}" style="display:inline-block;padding:14px 36px;font-size:14px;font-weight:bold;letter-spacing:1px;color:#F9F7F2;text-decoration:none;">
                      Track Your Order
                    </a>
                  </td>
                </tr>
              </table>
              <p style="margin:16px 0 0;font-size:13px;">
                <a href="${whatsappUrl}" style="color:#1B3B2B;text-decoration:underline;">Message Us on WhatsApp</a>
              </p>
            </td>
          </tr>
          <tr>
            <td style="background-color:#F1ECE3;padding:16px 28px;text-align:center;">
              <p style="margin:0;font-size:11px;line-height:1.6;color:rgba(30,36,33,0.55);">
                Soot &amp; Co. &middot; Jalalpur Jattan &amp; Gujrat, Pakistan<br />
                Nationwide delivery &middot; COD &amp; prepaid available
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function buildOrderConfirmationText(
  order: OrderDoc,
  trackUrl: string,
  whatsappUrl: string
): string {
  const firstName = order.customer.name.trim().split(/\s+/)[0] ?? "";
  const paymentLabel =
    PAYMENT_METHOD_LABELS[order.payment.method] ?? order.payment.method;
  const items = order.items
    .map(
      (item) =>
        `- ${item.name} (${item.colorName}, ${item.size}) x ${item.qty} — ${formatPkr(
          item.pricePkr * item.qty
        )}`
    )
    .join("\n");

  return [
    `Assalam-o-Alaikum ${firstName},`,
    "",
    `Shukriya! Your Soot & Co. order #${order.orderNumber} has been received.`,
    "",
    items,
    "",
    `Subtotal: ${formatPkr(order.payment.subtotalPkr)}`,
    order.payment.discountPkr > 0
      ? `Prepaid Discount: -${formatPkr(order.payment.discountPkr)}`
      : null,
    `Shipping: ${
      order.payment.shippingPkr === 0
        ? "Free"
        : formatPkr(order.payment.shippingPkr)
    }`,
    `Total: ${formatPkr(order.payment.totalPkr)}`,
    `Payment Method: ${paymentLabel}`,
    "",
    `Delivery to: ${order.customer.city} — ${order.customer.address}`,
    "",
    `Track your order: ${trackUrl}`,
    `WhatsApp us: ${whatsappUrl}`,
  ]
    .filter(Boolean)
    .join("\n");
}

/**
 * Sends the customer-facing order confirmation via Resend. Never throws —
 * a missing recipient email or API key, or a Resend outage, must not break
 * checkout. Returns { sent: false, skipped: true } when it can't/shouldn't send.
 */
export async function sendOrderConfirmationEmail(
  order: OrderDoc
): Promise<SendEmailResult> {
  const apiKey = process.env.RESEND_API_KEY;
  const to = order.customer.email?.trim();
  if (!to || !apiKey) {
    console.info(
      `[email] Order confirmation skipped for ${order.orderNumber}: ${
        !to ? "no customer email on the order" : "RESEND_API_KEY is not set"
      }`
    );
    return { sent: false, skipped: true };
  }

  const siteUrl = (
    process.env.NEXT_PUBLIC_SITE_URL ?? "https://sootandco.com"
  ).replace(/\/+$/, "");
  const trackUrl = `${siteUrl}/track?orderId=${encodeURIComponent(
    order.orderNumber
  )}&phone=${encodeURIComponent(order.customer.phone)}`;
  const whatsappDigits = LINKS.whatsappNumber.replace(/\D/g, "");
  const whatsappUrl = `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(
    `Assalam-o-Alaikum Soot & Co., I have a question about my order ${order.orderNumber}.`
  )}`;

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      signal: AbortSignal.timeout(10_000),
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from:
          process.env.EMAIL_FROM ?? "Soot & Co. <orders@sootandco.com>",
        reply_to: process.env.EMAIL_REPLY_TO || undefined,
        to: [to],
        subject: `Order confirmed — ${order.orderNumber} | Soot & Co.`,
        html: buildOrderConfirmationHtml(order, trackUrl, whatsappUrl),
        text: buildOrderConfirmationText(order, trackUrl, whatsappUrl),
      }),
    });

    if (!response.ok) {
      const body = await response.text().catch(() => "");
      console.error(
        `[email] Order confirmation failed (${response.status}) for ${order.orderNumber}: ${body}`
      );
      return { sent: false, error: `Resend ${response.status}` };
    }

    const json = (await response.json().catch(() => null)) as {
      id?: string;
    } | null;
    console.info(
      `[email] Order confirmation sent for ${order.orderNumber} (id: ${json?.id ?? "unknown"})`
    );
    return { sent: true, id: json?.id };
  } catch (err) {
    console.error(
      `[email] Order confirmation failed for ${order.orderNumber}:`,
      err
    );
    return {
      sent: false,
      error: err instanceof Error ? err.message : "Unknown error",
    };
  }
}
