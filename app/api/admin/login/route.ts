import { fail, handleRouteError, ok } from "@/lib/apiResponse";
import { ADMIN_SESSION_COOKIE, createAdminSessionToken } from "@/lib/adminSession";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const expected = process.env.ADMIN_API_KEY;
    if (!expected) return fail("Admin authentication is not configured.", 500);

    const body = (await req.json().catch(() => null)) as { key?: unknown } | null;
    if (!body || typeof body.key !== "string" || body.key !== expected) {
      return fail("Invalid admin key.", 401);
    }

    const response = ok({ authenticated: true });
    response.headers.append(
      "Set-Cookie",
      `${ADMIN_SESSION_COOKIE}=${createAdminSessionToken()}; Path=/; HttpOnly; SameSite=Lax; Max-Age=28800${process.env.NODE_ENV === "production" ? "; Secure" : ""}`
    );
    return response;
  } catch (err) {
    return handleRouteError(err);
  }
}
