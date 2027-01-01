import { connectDB } from "@/lib/db";
import { fail, handleRouteError, ok } from "@/lib/apiResponse";
import { normalizeContact, waitlistSchema } from "@/lib/validation";
import { Waitlist } from "@/models/Waitlist";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const body = waitlistSchema.parse(await req.json());
    await connectDB();

    const entry = await Waitlist.create({
      name: body.name || undefined,
      contact: normalizeContact(body.contact),
      source: body.source || "coming-soon",
    });

    return ok({ id: entry._id.toString() }, 201);
  } catch (err) {
    // Duplicate key (Mongo 11000) → friendly "already on the list" message.
    if (
      typeof err === "object" &&
      err !== null &&
      (err as { code?: number }).code === 11000
    ) {
      return fail("You're already on the early access list!", 409);
    }
    return handleRouteError(err);
  }
}
