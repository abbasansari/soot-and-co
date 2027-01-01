/** Validates the `x-admin-key` header against ADMIN_API_KEY. Fails closed. */
export function isAdminRequest(req: Request): boolean {
  const expected = process.env.ADMIN_API_KEY;
  const provided = req.headers.get("x-admin-key");
  return !!expected && !!provided && provided === expected;
}
