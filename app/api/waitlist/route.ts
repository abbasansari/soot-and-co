import { connectDB } from "@/lib/db";
import { fail, handleRouteError, ok } from "@/lib/apiResponse";
import { normalizeContact, waitlistSchema } from "@/lib/validation";
import { Waitlist } from "@/models/Waitlist";
import { clientIp, getRateLimiter, tooManyRequests } from "@/lib/rateLimit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const WAITLIST_RATE_LIMIT = 5; // per minute per IP

export async function POST(req: Request) {
  try {
    const rl = await getRateLimiter().check(
      `waitlist:${clientIp(req)}`,
      WAITLIST_RATE_LIMIT,
      60_000
    );
    if (!rl.allowed) return tooManyRequests(rl.retryAfterSec);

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
