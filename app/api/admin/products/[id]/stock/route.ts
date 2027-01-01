import mongoose from "mongoose";
import { revalidateTag } from "next/cache";
import { connectDB } from "@/lib/db";
import { fail, handleRouteError, ok } from "@/lib/apiResponse";
import { isAdminRequest } from "@/lib/adminAuth";
import { adminStockPatchSchema } from "@/lib/validation";
import { Product } from "@/models/Product";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    if (!isAdminRequest(req)) return fail("Unauthorized.", 401);

    const { id } = await params;
    if (!mongoose.Types.ObjectId.isValid(id)) return fail("Invalid product id.", 400);

    const body = adminStockPatchSchema.parse(await req.json());
    await connectDB();

    const product = await Product.findOneAndUpdate(
      { _id: id, "variants.sku": body.sku },
      { $set: { "variants.$.stock": body.stock } },
      { new: true, runValidators: true }
    ).lean();

    if (!product) return fail("Product variant not found.", 404);
    revalidateTag("products");
    const variant = product.variants.find((item) => item.sku === body.sku);
    return ok({ product, variant });
  } catch (err) {
    return handleRouteError(err);
  }
}
