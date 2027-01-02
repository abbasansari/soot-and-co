import mongoose from "mongoose";
import { after } from "next/server";
import { connectDB } from "@/lib/db";
import { fail, handleRouteError, ok } from "@/lib/apiResponse";
import {
  normalizePkPhone,
  orderSchema,
  PREPAID_METHODS,
} from "@/lib/validation";
import { Order } from "@/models/Order";
import { Product } from "@/models/Product";
import { clientIp, getRateLimiter, tooManyRequests } from "@/lib/rateLimit";
import { sendOrderConfirmationEmail } from "@/lib/email";
import { sendOrderNotifications } from "@/lib/notifications";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const FREE_SHIPPING_THRESHOLD = 5000; // PKR
const SHIPPING_FEE = 250; // PKR
const PREPAID_DISCOUNT_RATE = 0.05;
const ORDER_RATE_LIMIT = 5; // per minute per IP

interface Deducted {
  productId: mongoose.Types.ObjectId;
  sku: string;
  qty: number;
}

async function restoreStock(deducted: Deducted[]): Promise<void> {
  await Promise.all(
    deducted.map((d) =>
      Product.updateOne(
        { _id: d.productId },
        { $inc: { "variants.$[v].stock": d.qty } },
        { arrayFilters: [{ "v.sku": d.sku }] }
      )
    )
  );
}

function generateOrderNumber(): string {
  return `SC-${String(Math.floor(10000 + Math.random() * 90000))}`;
}

function orderResponse(order: {
  orderNumber: string;
  createdAt: Date;
  payment: {
    subtotalPkr: number;
    discountPkr: number;
    shippingPkr: number;
    totalPkr: number;
  };
}) {
  return {
    orderNumber: order.orderNumber,
    createdAt: order.createdAt,
    totals: {
      subtotalPkr: order.payment.subtotalPkr,
      discountPkr: order.payment.discountPkr,
      shippingPkr: order.payment.shippingPkr,
      totalPkr: order.payment.totalPkr,
    },
  };
}

export async function POST(req: Request) {
  try {
    const rl = await getRateLimiter().check(
      `orders:${clientIp(req)}`,
      ORDER_RATE_LIMIT,
      60_000
    );
    if (!rl.allowed) return tooManyRequests(rl.retryAfterSec);

    const body = orderSchema.parse(await req.json());

    // Honeypot: real users never see/fill `website`; bots do. Reject silently.
    if (body.website && body.website.trim().length > 0) {
      return fail("Invalid request.", 400);
    }

    await connectDB();

    // Idempotency: a retried checkout (same key) returns the existing order
    // without touching stock again.
    if (body.idempotencyKey) {
      const existing = await Order.findOne({
        idempotencyKey: body.idempotencyKey,
      }).lean();
      if (existing) return ok(orderResponse(existing), 200);
    }

    // Aggregate duplicate SKUs so each variant is deducted once.
    const requested = new Map<string, { qty: number; size?: string }>();
    for (const item of body.items) {
      const prev = requested.get(item.sku);
      requested.set(item.sku, {
        qty: (prev?.qty ?? 0) + item.qty,
        size: prev?.size ?? item.size,
      });
    }

    // Resolve every SKU to a live product + variant first (no stock touched yet).
    interface ResolvedItem {
      product: { _id: mongoose.Types.ObjectId; name: string; pricePkr: number };
      variant: { sku: string; colorName: string; size: string; stock: number };
      qty: number;
    }
    const resolved: ResolvedItem[] = [];

    for (const [sku, { qty, size }] of requested) {
      const product = await Product.findOne({
        isActive: true,
        "variants.sku": sku,
      }).lean();

      const variant = product?.variants.find((v) => v.sku === sku);
      if (!product || !variant) {
        return fail(`Unknown or unavailable item (SKU: ${sku}).`, 400, {
          unavailableSku: sku,
        });
      }
      if (size && variant.size !== size) {
        return fail(`Size mismatch for ${variant.colorName} (${sku}).`, 400);
      }
      if (variant.stock < qty) {
        return fail(`Only ${variant.stock} left of ${variant.colorName} ${variant.size}.`, 409);
      }
      resolved.push({ product, variant, qty });
    }

    // Atomically deduct stock per variant; roll back on any failure.
    const deducted: Deducted[] = [];
    try {
      for (const { product, variant, qty } of resolved) {
        const updated = await Product.findOneAndUpdate(
          { _id: product._id },
          { $inc: { "variants.$[v].stock": -qty } },
          {
            arrayFilters: [{ "v.sku": variant.sku, "v.stock": { $gte: qty } }],
            new: true,
          }
        );
        const after = updated?.variants.find((v) => v.sku === variant.sku);
        if (!updated || !after || after.stock < 0) {
          throw new Error(`INSUFFICIENT_STOCK:${variant.sku}`);
        }
        deducted.push({ productId: product._id, sku: variant.sku, qty });
      }
    } catch (err) {
      await restoreStock(deducted);
      if (err instanceof Error && err.message.startsWith("INSUFFICIENT_STOCK")) {
        return fail("An item just sold out. Please review your cart and try again.", 409);
      }
      throw err;
    }

    // All prices calculated server-side — client totals are never trusted.
    const subtotalPkr = resolved.reduce(
      (sum, { product, qty }) => sum + product.pricePkr * qty,
      0
    );
    const shippingPkr = subtotalPkr >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FEE;
    const discountPkr = PREPAID_METHODS.has(body.paymentMethod)
      ? Math.round(subtotalPkr * PREPAID_DISCOUNT_RATE)
      : 0;
    const totalPkr = subtotalPkr - discountPkr + shippingPkr;

    const phone = normalizePkPhone(body.customer.phone) ?? body.customer.phone;

    // Retry order-number generation on the rare unique-collision.
    let order = null;
    for (let attempt = 0; attempt < 5 && !order; attempt++) {
      try {
        order = await Order.create({
          orderNumber: generateOrderNumber(),
          idempotencyKey: body.idempotencyKey || undefined,
          customer: {
            name: body.customer.name,
            phone,
            email: body.customer.email || undefined,
            city: body.customer.city,
            address: body.customer.address,
            notes: body.customer.notes || undefined,
          },
          items: resolved.map(({ product, variant, qty }) => ({
            productId: product._id,
            name: product.name,
            sku: variant.sku,
            colorName: variant.colorName,
            size: variant.size,
            pricePkr: product.pricePkr,
            qty,
          })),
          payment: {
            method: body.paymentMethod,
            subtotalPkr,
            discountPkr,
            shippingPkr,
            totalPkr,
            isPaid: false,
          },
          fulfillment: { status: "PENDING" },
        });
      } catch (err) {
        const isDup =
          typeof err === "object" &&
          err !== null &&
          (err as { code?: number }).code === 11000;
        // Lost an idempotency race: another request already created this order.
        // Restore the stock we just deducted and return the winner's order.
        if (isDup && body.idempotencyKey) {
          const existing = await Order.findOne({
            idempotencyKey: body.idempotencyKey,
          }).lean();
          if (existing) {
            await restoreStock(deducted);
            return ok(orderResponse(existing), 200);
          }
        }
        if (!isDup || attempt === 4) throw err;
      }
    }

    // Non-blocking notifications: respond first, then deliver email/WhatsApp.
    // In production, replace this fire-and-forget hook with an Inngest or BullMQ job.
    const createdOrder = order!;
    after(async () => {
      // Run in parallel so a slow/hung admin notification can never starve
      // the customer-facing confirmation. Fully isolated from the 201.
      const [notifications, confirmation] = await Promise.allSettled([
        sendOrderNotifications(createdOrder),
        sendOrderConfirmationEmail(createdOrder),
      ]);
      if (notifications.status === "rejected") {
        console.error("[notifications] Post-order notification failed:", notifications.reason);
      }
      if (confirmation.status === "rejected") {
        console.error("[email] Order confirmation email failed:", confirmation.reason);
      }
    });

    return ok(orderResponse(createdOrder), 201);
  } catch (err) {
    return handleRouteError(err);
  }
}
