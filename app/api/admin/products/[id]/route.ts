import mongoose from "mongoose";
import { revalidateTag } from "next/cache";
import { connectDB } from "@/lib/db";
import { fail, handleRouteError, ok } from "@/lib/apiResponse";
import { isAdminRequest } from "@/lib/adminAuth";
import { adminProductPatchSchema } from "@/lib/validation";
import {
  findConflictingSkus,
  resolveStatusFlags,
  uniqueProductSlug,
  variantImagesFor,
} from "@/lib/adminProducts";
import { Product } from "@/models/Product";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

function isUnstitchedSize(size: string): boolean {
  return size.startsWith("Unstitched");
}

function inferCollectionType(sizes: string[]) {
  const hasUnstitched = sizes.some(isUnstitchedSize);
  const hasStitched = sizes.some((size) => !isUnstitchedSize(size));
  if (hasUnstitched && hasStitched) return "both";
  if (hasUnstitched) return "unstitched";
  if (hasStitched) return "stitched";
  return undefined;
}

export async function PATCH(req: Request, { params }: RouteContext) {
  try {
    if (!isAdminRequest(req)) return fail("Unauthorized.", 401);

    const { id } = await params;
    if (!mongoose.Types.ObjectId.isValid(id)) return fail("Invalid product id.", 400);

    const input = adminProductPatchSchema.parse(await req.json());
    await connectDB();

    const existing = await Product.findById(id, {
      slug: 1,
      status: 1,
      isActive: 1,
      variants: 1,
      images: 1,
      imageMeta: 1,
    }).lean();
    if (!existing) return fail("Product not found.", 404);

    if (input.variants) {
      const conflicts = await findConflictingSkus(
        input.variants.map((variant) => variant.sku),
        id
      );
      if (conflicts.length > 0) {
        return fail(`These SKUs already exist on another product: ${conflicts.join(", ")}.`, 409);
      }
    }

    // Slug is editable but must stay unique; uniquify when the caller changes it.
    const slug =
      input.slug && input.slug !== existing.slug
        ? await uniqueProductSlug(input.slug, id)
        : undefined;

    const collectionType =
      input.collectionType ??
      (input.variants
        ? inferCollectionType(input.variants.map((variant) => variant.size))
        : undefined) ??
      undefined;

    const statusFlags = resolveStatusFlags(
      { status: input.status, isActive: input.isActive },
      { status: existing.status, isActive: existing.isActive }
    );

    const nextImages = input.images?.filter(Boolean);
    const imageMeta = (input.imageMeta ?? existing.imageMeta ?? [])
      .filter((meta) => (nextImages ?? existing.images ?? []).includes(meta.url))
      .map((meta) => ({
        url: meta.url,
        alt: meta.alt || undefined,
        colorName: meta.colorName || undefined,
      }));

    const update: Record<string, unknown> = {
      name: input.name,
      slug,
      category: input.category,
      description: input.description,
      urduTagline: input.urduName,
      pricePkr: input.pricePkr,
      compareAtPricePkr:
        input.compareAtPricePkr === undefined ? undefined : (input.compareAtPricePkr ?? null),
      gsm: input.gsm,
      weave: input.weave,
      cutLength: input.cutLength,
      images: nextImages,
      imageMeta: input.imageMeta !== undefined || nextImages !== undefined ? imageMeta : undefined,
      status: statusFlags.status,
      isFeatured: input.isFeatured,
      isActive: statusFlags.isActive ?? input.isActive,
      collectionType,
      // Only rewrite variant photography when the caller sent an image list;
      // otherwise keep whatever each variant already carries.
      variants: input.variants
        ? input.variants.map((variant) => ({
            sku: variant.sku,
            colorName: variant.colorName,
            colorHex: variant.colorHex,
            size: variant.size,
            stock: variant.stock,
            ...(nextImages || input.imageMeta
              ? {
                  images: variantImagesFor(
                    variant.colorName,
                    nextImages ?? (existing.images ?? []).filter(Boolean),
                    imageMeta
                  ),
                }
              : {}),
          }))
        : undefined,
    };

    // Only touch the fields the caller actually sent, so partial updates (e.g. a
    // lone `isActive` toggle) never blank out the rest of the document.
    const $set = Object.fromEntries(
      Object.entries(update).filter(([, value]) => value !== undefined)
    );

    if (Object.keys($set).length === 0) return fail("Provide at least one field to update.", 400);

    const product = await Product.findByIdAndUpdate(id, { $set }, {
      new: true,
      runValidators: true,
    }).lean();

    if (!product) return fail("Product not found.", 404);

    revalidateTag("products");
    return ok({ product });
  } catch (err) {
    return handleRouteError(err);
  }
}

/** Soft delete: historical orders keep their line-item snapshots intact. */
export async function DELETE(req: Request, { params }: RouteContext) {
  try {
    if (!isAdminRequest(req)) return fail("Unauthorized.", 401);

    const { id } = await params;
    if (!mongoose.Types.ObjectId.isValid(id)) return fail("Invalid product id.", 400);

    await connectDB();
    const product = await Product.findByIdAndUpdate(
      id,
      { $set: { isActive: false } },
      { new: true }
    ).lean();

    if (!product) return fail("Product not found.", 404);

    revalidateTag("products");
    return ok({ product });
  } catch (err) {
    return handleRouteError(err);
  }
}
