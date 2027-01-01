import { connectDB } from "@/lib/db";
import { fail, handleRouteError, ok } from "@/lib/apiResponse";
import { normalizePkPhone, phoneDigits } from "@/lib/validation";
import { Order } from "@/models/Order";
import { clientIp, getRateLimiter, tooManyRequests } from "@/lib/rateLimit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const TRACK_RATE_LIMIT = 15; // per minute per IP

export async function GET(req: Request) {
  try {
    const rl = await getRateLimiter().check(
      `track:${clientIp(req)}`,
      TRACK_RATE_LIMIT,
      60_000
    );
    if (!rl.allowed) return tooManyRequests(rl.retryAfterSec);

    const { searchParams } = new URL(req.url);
    const orderNumber = searchParams.get("orderNumber")?.trim().toUpperCase();
    const phone = searchParams.get("phone")?.trim();

    if (!orderNumber || !phone) {
      return fail("orderNumber and phone are required.", 400);
    }

    await connectDB();
    const order = await Order.findOne({ orderNumber }).lean();
    if (!order) return fail("Order not found.", 404);

    // Accept normalized full phone match (any PK format) or the last 4 digits.
    const stored = phoneDigits(order.customer.phone);
    const provided = phoneDigits(phone);
    const normalized = normalizePkPhone(phone);
    const phoneMatches =
      stored === provided ||
      (normalized !== null && stored === phoneDigits(normalized)) ||
      (provided.length === 4 && stored.endsWith(provided));

    if (!phoneMatches) return fail("Order not found.", 404);

    return ok({
      orderNumber: order.orderNumber,
      status: order.fulfillment.status,
      courier: order.fulfillment.courier ?? null,
      trackingNumber: order.fulfillment.trackingNumber ?? null,
      items: order.items.map((i) => ({
        name: i.name,
        colorName: i.colorName,
        size: i.size,
        qty: i.qty,
        pricePkr: i.pricePkr,
      })),
      payment: {
        method: order.payment.method,
        totalPkr: order.payment.totalPkr,
        isPaid: order.payment.isPaid,
      },
      placedAt: order.createdAt,
    });
  } catch (err) {
    return handleRouteError(err);
  }
}
