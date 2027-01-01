import { revalidatePath, revalidateTag } from "next/cache";
import { fail, handleRouteError, ok } from "@/lib/apiResponse";
import { isAdminRequest } from "@/lib/adminAuth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    if (!isAdminRequest(req)) return fail("Unauthorized.", 401);

    revalidateTag("products");
    revalidatePath("/");
    revalidatePath("/shop");
    revalidatePath("/unstitched");
    revalidatePath("/stitched");

    return ok({ revalidated: true, tags: ["products"] });
  } catch (err) {
    return handleRouteError(err);
  }
}
