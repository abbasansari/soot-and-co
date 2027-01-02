import crypto from "crypto";
import { fail, handleRouteError, ok } from "@/lib/apiResponse";
import { isAdminRequest } from "@/lib/adminAuth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/avif"]);
const CLOUDINARY_FOLDER = "soot-and-co/products";

function cloudinaryConfig() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (!cloudName || !apiKey || !apiSecret) return null;
  return { cloudName, apiKey, apiSecret };
}

function cloudinarySignature(params: Record<string, string | number>, apiSecret: string): string {
  const sorted = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join("&");
  return crypto.createHash("sha1").update(sorted + apiSecret).digest("hex");
}

export async function POST(req: Request) {
  try {
    if (!isAdminRequest(req)) return fail("Unauthorized.", 401);

    const config = cloudinaryConfig();
    if (!config) {
      return fail(
        "Cloudinary is not configured yet. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET.",
        503
      );
    }

    let formData: FormData;
    try {
      formData = await req.formData();
    } catch {
      return fail("Expected multipart/form-data with a `file` field.", 400);
    }

    const file = formData.get("file");
    if (!(file instanceof File)) {
      return fail("Missing `file` field in the upload.", 400);
    }
    if (!ALLOWED_TYPES.has(file.type)) {
      return fail("Only JPEG, PNG, WebP, and AVIF images are allowed.", 415);
    }
    if (file.size > MAX_FILE_SIZE) {
      return fail("Image must be 5 MB or smaller.", 413);
    }

    const timestamp = Math.floor(Date.now() / 1000);
    const signatureParams = {
      folder: CLOUDINARY_FOLDER,
      timestamp,
    };
    const signature = cloudinarySignature(signatureParams, config.apiSecret);

    const cloudinaryForm = new FormData();
    cloudinaryForm.append("file", file);
    cloudinaryForm.append("api_key", config.apiKey);
    cloudinaryForm.append("timestamp", String(timestamp));
    cloudinaryForm.append("folder", CLOUDINARY_FOLDER);
    cloudinaryForm.append("signature", signature);

    const cloudinaryRes = await fetch(
      `https://api.cloudinary.com/v1_1/${config.cloudName}/image/upload`,
      { method: "POST", body: cloudinaryForm }
    );
    const cloudinaryJson = (await cloudinaryRes.json().catch(() => null)) as
      | { secure_url?: string; error?: { message?: string } }
      | null;

    if (!cloudinaryRes.ok || !cloudinaryJson?.secure_url) {
      const message = cloudinaryJson?.error?.message ?? "Cloudinary upload failed.";
      return fail(`Upload failed: ${message}`, 502);
    }

    return ok({ url: cloudinaryJson.secure_url }, 201);
  } catch (err) {
    return handleRouteError(err);
  }
}
