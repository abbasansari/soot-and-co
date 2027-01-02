import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { fail, handleRouteError, ok } from "@/lib/apiResponse";
import { isAdminRequest } from "@/lib/adminAuth";
import { adminOrderPatchSchema } from "@/lib/validation";
import {
  describeIllegalTransition,
  isLegalTransition,
  type OrderStatus,
} from "@/lib/fulfillment";
import { Order } from "@/models/Order";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    if (!isAdminRequest(req)) return fail("Unauthorized.", 401);

    const { id } = await params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return fail("Invalid order id.", 400);
    }

    const body = adminOrderPatchSchema.parse(await req.json());
    await connectDB();

    const current = await Order.findById(id)
      .select("fulfillment.status")
      .lean();
    if (!current) return fail("Order not found.", 404);

    const $set: Record<string, unknown> = {};
    const update: Record<string, unknown> = {};
    if (body.status !== undefined) {
      const from = current.fulfillment.status as OrderStatus;
      if (!isLegalTransition(from, body.status)) {
        return fail(describeIllegalTransition(from, body.status), 409);
      }
      if (body.status !== from) {
        $set["fulfillment.status"] = body.status;
        update.$push = {
          statusHistory: {
            status: body.status,
            note: body.note || undefined,
            at: new Date(),
          },
        };
      }
    }
    if (body.courier !== undefined) $set["fulfillment.courier"] = body.courier;
    if (body.trackingNumber !== undefined)
      $set["fulfillment.trackingNumber"] = body.trackingNumber;
    if (body.isPaid !== undefined) $set["payment.isPaid"] = body.isPaid;
    if (Object.keys($set).length) update.$set = $set;

    if (Object.keys(update).length === 0) {
      const unchanged = await Order.findById(id).lean();
      return ok({ order: unchanged });
    }

    const order = await Order.findByIdAndUpdate(id, update, {
      new: true,
      runValidators: true,
    }).lean();

    if (!order) return fail("Order not found.", 404);
    return ok({ order });
  } catch (err) {
    return handleRouteError(err);
  }
}
