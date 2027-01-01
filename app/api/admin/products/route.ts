import { connectDB } from "@/lib/db";
import { fail, handleRouteError, ok } from "@/lib/apiResponse";
import { isAdminRequest } from "@/lib/adminAuth";
import { Product } from "@/models/Product";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    if (!isAdminRequest(req)) return fail("Unauthorized.", 401);
    await connectDB();
    const products = await Product.find({}).sort({ name: 1 }).lean();
    return ok({ products });
  } catch (err) {
    return handleRouteError(err);
  }
}
