import { connectDB } from "@/lib/db";
import { fail, handleRouteError, ok } from "@/lib/apiResponse";
import { isAdminRequest } from "@/lib/adminAuth";
import { Waitlist } from "@/models/Waitlist";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    if (!isAdminRequest(req)) return fail("Unauthorized.", 401);

    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search")?.trim();
    const limit = Math.min(Number(searchParams.get("limit")) || 500, 2000);

    const filter: Record<string, unknown> = {};
    if (search) {
      const safeSearch = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.$or = [
        { name: { $regex: safeSearch, $options: "i" } },
        { contact: { $regex: safeSearch, $options: "i" } },
      ];
    }

    await connectDB();
    const [entries, total] = await Promise.all([
      Waitlist.find(filter).sort({ createdAt: -1 }).limit(limit).lean(),
      Waitlist.countDocuments({}),
    ]);

    return ok({ entries, total });
  } catch (err) {
    return handleRouteError(err);
  }
}
