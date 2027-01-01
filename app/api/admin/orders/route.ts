import { connectDB } from "@/lib/db";
import { fail, handleRouteError, ok } from "@/lib/apiResponse";
import { isAdminRequest } from "@/lib/adminAuth";
import { Order } from "@/models/Order";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    if (!isAdminRequest(req)) return fail("Unauthorized.", 401);

    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status");
    const search = searchParams.get("search")?.trim();
    const limit = Math.min(Number(searchParams.get("limit")) || 100, 500);

    const filter: Record<string, unknown> = {};
    if (status) filter["fulfillment.status"] = status;
    if (search) {
      const safeSearch = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.$or = [
        { orderNumber: { $regex: safeSearch, $options: "i" } },
        { "customer.phone": { $regex: safeSearch, $options: "i" } },
      ];
    }

    await connectDB();
    const orders = await Order.find(filter)
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();

    return ok({ orders });
  } catch (err) {
    return handleRouteError(err);
  }
}
