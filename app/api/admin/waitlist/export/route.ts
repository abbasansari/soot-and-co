import { connectDB } from "@/lib/db";
import { fail, handleRouteError } from "@/lib/apiResponse";
import { isAdminRequest } from "@/lib/adminAuth";
import { Waitlist } from "@/models/Waitlist";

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
    const search = searchParams.get("search")?.trim();

    const filter: Record<string, unknown> = {};
    if (search) {
      const safeSearch = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.$or = [
        { name: { $regex: safeSearch, $options: "i" } },
        { contact: { $regex: safeSearch, $options: "i" } },
      ];
    }

    await connectDB();
    const entries = await Waitlist.find(filter).sort({ createdAt: -1 }).limit(5000).lean();
    const rows = [
      ["Name", "Phone", "Email", "Source", "Joined At"],
      ...entries.map((entry) => {
        const isEmail = entry.contact.includes("@");
        return [
          entry.name ?? "",
          // Digits-only international format (92XXXXXXXXXX) for WhatsApp broadcast tools.
          isEmail ? "" : entry.contact.replace(/\D/g, ""),
          isEmail ? entry.contact : "",
          entry.source ?? "",
          entry.createdAt ? new Date(entry.createdAt).toISOString() : "",
        ];
      }),
    ];
    const csv = rows.map((row) => row.map(csvCell).join(",")).join("\r\n");

    return new Response(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="soot-co-waitlist-${new Date().toISOString().slice(0, 10)}.csv"`,
      },
    });
  } catch (err) {
    return handleRouteError(err);
  }
}
