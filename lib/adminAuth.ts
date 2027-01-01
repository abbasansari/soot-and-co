import { ADMIN_SESSION_COOKIE, isAdminSessionToken } from "@/lib/adminSession";

/** Validates either the x-admin-key header or the HttpOnly admin session cookie. Fails closed. */
export function isAdminRequest(req: Request): boolean {
  const expected = process.env.ADMIN_API_KEY;
  const headerKey = req.headers.get("x-admin-key");
  if (expected && headerKey && headerKey === expected) return true;

  const cookie = req.headers.get("cookie") ?? "";
  const session = cookie
    .split(";")
    .map((part) => part.trim())
    .find((part) => {
      const separator = part.indexOf("=");
      return separator > 0 && part.slice(0, separator) === ADMIN_SESSION_COOKIE;
    })
    ?.slice(ADMIN_SESSION_COOKIE.length + 1) ?? "";

  try {
    return isAdminSessionToken(decodeURIComponent(session));
  } catch {
    return false;
  }
}
