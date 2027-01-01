import { connectDB } from "@/lib/db";
import { handleRouteError, ok } from "@/lib/apiResponse";
import { PRODUCT_CATEGORIES } from "@/lib/validation";
import { Product } from "@/models/Product";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type SortKey = "price_asc" | "price_desc" | "newest";

const SORTS: Record<SortKey, Record<string, 1 | -1>> = {
  price_asc: { pricePkr: 1 },
  price_desc: { pricePkr: -1 },
  newest: { createdAt: -1 },
};

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const category = searchParams.get("category");
    const featured = searchParams.get("featured");
    const sortParam = searchParams.get("sort") as SortKey | null;

    const filter: Record<string, unknown> = { isActive: true };
    if (category) {
      if (!(PRODUCT_CATEGORIES as readonly string[]).includes(category)) {
        return ok([]);
      }
      filter.category = category;
    }
    if (featured === "true") filter.isFeatured = true;

    await connectDB();
    const sort = SORTS[sortParam ?? "newest"] ?? SORTS.newest;
    const products = await Product.find(filter).sort(sort).lean();

    return ok({ products });
  } catch (err) {
    return handleRouteError(err);
  }
}
