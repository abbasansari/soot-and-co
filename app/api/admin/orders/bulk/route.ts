import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { fail, handleRouteError, ok } from "@/lib/apiResponse";
import { isAdminRequest } from "@/lib/adminAuth";
import { adminBulkOrderPatchSchema } from "@/lib/validation";
import { isLegalTransition, type OrderStatus } from "@/lib/fulfillment";
import { Order } from "@/models/Order";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(req: Request) {
  try {
    if (!isAdminRequest(req)) return fail("Unauthorized.", 401);

    const body = adminBulkOrderPatchSchema.parse(await req.json());
    const orderIds = body.orderIds.filter((id) => mongoose.Types.ObjectId.isValid(id));
    if (orderIds.length === 0) return fail("No valid order ids provided.", 400);

    await connectDB();
    const existing = await Order.find({ _id: { $in: orderIds } })
      .select("orderNumber fulfillment.status")
      .lean();

    // Only apply transitions that are legal from each order's current status;
    // the rest are reported back so the UI can say exactly what was skipped.
    const applicable: mongoose.Types.ObjectId[] = [];
    const skipped: Array<{ orderId: string; orderNumber: string; status: string }> = [];
    for (const order of existing) {
      const from = order.fulfillment.status as OrderStatus;
      if (from !== body.status && isLegalTransition(from, body.status)) {
        applicable.push(order._id);
      } else {
        skipped.push({
          orderId: String(order._id),
          orderNumber: order.orderNumber,
          status: from,
        });
      }
    }

    let matched = 0;
    let modified = 0;
    if (applicable.length > 0) {
      const now = new Date();
      const result = await Order.bulkWrite(
        applicable.map((id) => ({
          updateOne: {
            filter: { _id: id },
            update: {
              $set: { "fulfillment.status": body.status },
              $push: {
                statusHistory: {
                  status: body.status,
                  note: body.note || `Bulk updated to ${body.status}`,
                  at: now,
                },
              },
            },
          },
        }))
      );
      matched = result.matchedCount;
      modified = result.modifiedCount;
    }

    return ok({ matched, modified, skipped });
  } catch (err) {
    return handleRouteError(err);
  }
}
