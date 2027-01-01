import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { fail, handleRouteError } from "@/lib/apiResponse";
import { isAdminRequest } from "@/lib/adminAuth";
import { Order } from "@/models/Order";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function csvCell(value: unknown): string {
  const text = value === null || value === undefined ? "" : String(value);
  return `"${text.replace(/"/g, '""')}"`;
}

export async function GET(req: Request) {
  try {
    if (!isAdminRequest(req)) return fail("Unauthorized.", 401);

    const { searchParams } = new URL(req.url);
    const ids = (searchParams.get("ids") ?? "")
      .split(",")
      .map((id) => id.trim())
      .filter((id) => mongoose.Types.ObjectId.isValid(id));
    const status = searchParams.get("status");
    const search = searchParams.get("search")?.trim();

    const filter: Record<string, unknown> = {};
    if (ids.length > 0) filter._id = { $in: ids.map((id) => new mongoose.Types.ObjectId(id)) };
    if (status) filter["fulfillment.status"] = status;
    if (search) {
      const safeSearch = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.$or = [
        { orderNumber: { $regex: safeSearch, $options: "i" } },
        { "customer.phone": { $regex: safeSearch, $options: "i" } },
      ];
    }

    await connectDB();
    const orders = await Order.find(filter).sort({ createdAt: -1 }).limit(500).lean();
    const rows = [
      ["Order #", "Name", "Phone", "City", "Address", "COD Amount", "Items", "Payment Method", "Status", "Tracking #"],
      ...orders.map((order) => [
        order.orderNumber,
        order.customer.name,
        order.customer.phone,
        order.customer.city,
        order.customer.address,
        order.payment.method === "COD" ? order.payment.totalPkr : "",
        order.items.map((item) => `${item.qty}x ${item.name} (${item.colorName} / ${item.size})`).join("; "),
        order.payment.method,
        order.fulfillment.status,
        order.fulfillment.trackingNumber ?? "",
      ]),
    ];
    const csv = rows.map((row) => row.map(csvCell).join(",")).join("\r\n");

    return new Response(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="soot-co-orders-${new Date().toISOString().slice(0, 10)}.csv"`,
      },
    });
  } catch (err) {
    return handleRouteError(err);
  }
}
