import { ZodError } from "zod";

/** Consistent JSON envelope: { success, data?, error? } */

export function ok(data: unknown, status = 200): Response {
  return Response.json({ success: true, data }, { status });
}

export function fail(
  error: string,
  status = 400,
  extra?: Record<string, unknown>
): Response {
  return Response.json({ success: false, error, ...extra }, { status });
}

function isDuplicateKeyError(err: unknown): boolean {
  return (
    typeof err === "object" &&
    err !== null &&
    (err as { code?: number }).code === 11000
  );
}

/** Convert thrown errors (Zod, Mongo duplicate keys, etc.) into API responses. */
export function handleRouteError(err: unknown): Response {
  if (err instanceof ZodError) {
    const message = err.issues
      .map((i) => {
        const path = i.path.length ? `${i.path.join(".")}: ` : "";
        return `${path}${i.message}`;
      })
      .join("; ");
    return fail(message || "Invalid request body.", 400);
  }

  if (isDuplicateKeyError(err)) {
    return fail("This record already exists.", 409);
  }

  console.error("[api] unhandled error:", err);
  return fail("Something went wrong. Please try again.", 500);
}
