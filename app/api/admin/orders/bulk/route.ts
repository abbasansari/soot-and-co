import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { fail, handleRouteError, ok } from "@/lib/apiResponse";
import { isAdminRequest } from "@/lib/adminAuth";
import { adminBulkOrderPatchSchema } from "@/lib/validation";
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
    const now = new Date();
    const result = await Order.bulkWrite(
      orderIds.map((id) => ({
        updateOne: {
          filter: { _id: new mongoose.Types.ObjectId(id) },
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

    return ok({ matched: result.matchedCount, modified: result.modifiedCount });
  } catch (err) {
    return handleRouteError(err);
  }
}
