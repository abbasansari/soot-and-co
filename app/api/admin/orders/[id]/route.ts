import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { fail, handleRouteError, ok } from "@/lib/apiResponse";
import { isAdminRequest } from "@/lib/adminAuth";
import { adminOrderPatchSchema } from "@/lib/validation";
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

    const $set: Record<string, unknown> = {};
    const $push: Record<string, unknown> = {};
    if (body.status !== undefined) {
      $set["fulfillment.status"] = body.status;
      $push["statusHistory"] = {
        status: body.status,
        note: body.note || undefined,
        at: new Date(),
      };
    }
    if (body.courier !== undefined) $set["fulfillment.courier"] = body.courier;
    if (body.trackingNumber !== undefined)
      $set["fulfillment.trackingNumber"] = body.trackingNumber;
    if (body.isPaid !== undefined) $set["payment.isPaid"] = body.isPaid;

    const order = await Order.findByIdAndUpdate(
      id,
      { $set, ...(Object.keys($push).length ? { $push } : {}) },
      {
        new: true,
        runValidators: true,
      }
    ).lean();

    if (!order) return fail("Order not found.", 404);
    return ok({ order });
  } catch (err) {
    return handleRouteError(err);
  }
}
