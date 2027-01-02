import mongoose from "mongoose";
import { Product } from "@/models/Product";
import type { ProductStatus } from "@/lib/validation";

export function slugifyProductSlug(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/['"]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120);
}

/** Generate a catalogue-unique slug, optionally ignoring one document. */
export async function uniqueProductSlug(
  base: string,
  excludeId?: string
): Promise<string> {
  const root = slugifyProductSlug(base) || "product";
  let candidate = root;
  let suffix = 2;

  for (;;) {
    const filter: Record<string, unknown> = { slug: candidate };
    if (excludeId && mongoose.Types.ObjectId.isValid(excludeId)) {
      filter._id = { $ne: new mongoose.Types.ObjectId(excludeId) };
    }
    const taken = await Product.exists(filter);
    if (!taken) return candidate;
    candidate = `${root}-${suffix}`;
    suffix += 1;
  }
}

/** SKUs must be unique across the whole catalogue, not just within one product. */
export async function findConflictingSkus(
  skus: string[],
  excludeId?: string
): Promise<string[]> {
  if (skus.length === 0) return [];
  const filter: Record<string, unknown> = { "variants.sku": { $in: skus } };
  if (excludeId && mongoose.Types.ObjectId.isValid(excludeId)) {
    filter._id = { $ne: new mongoose.Types.ObjectId(excludeId) };
  }
  const clashes = await Product.find(filter, { "variants.sku": 1 }).lean();
  const taken = new Set<string>();
  for (const product of clashes) {
    for (const variant of product.variants ?? []) taken.add(variant.sku);
  }
  return skus.filter((sku) => taken.has(sku));
}

/**
 * Reconcile the storefront-facing `isActive` flag with the editorial `status`.
 * Drafts never reach the storefront (the catalog only filters `isActive`), so a
 * draft always saves inactive; publishing defaults to active; activating a
 * stored draft promotes it to published.
 */
export function resolveStatusFlags(
  input: { status?: ProductStatus; isActive?: boolean },
  existing?: { status?: string; isActive?: boolean }
): { status?: ProductStatus; isActive?: boolean } {
  const existingStatus: ProductStatus =
    existing?.status === "draft" ? "draft" : "published";

  if (input.status === "draft") {
    return { status: "draft", isActive: false };
  }
  if (input.status === "published") {
    return { status: "published", isActive: input.isActive ?? true };
  }
  if (input.isActive === false) {
    return { isActive: false };
  }
  if (input.isActive === true) {
    return {
      isActive: true,
      ...(existingStatus === "draft" ? { status: "published" as const } : {}),
    };
  }
  return {};
}

/**
 * Images for one sellable variant: when the admin assigned photos to this
 * colour via imageMeta, the variant shows only those; otherwise it keeps the
 * product-level gallery (the pre-imageMeta behaviour).
 */
export function variantImagesFor(
  colorName: string,
  images: string[],
  imageMeta?: Array<{ url: string; colorName?: string }>
): string[] {
  const assigned = new Set(
    (imageMeta ?? [])
      .filter((meta) => meta.colorName && meta.colorName === colorName)
      .map((meta) => meta.url)
  );
  const matched = images.filter((url) => assigned.has(url));
  return matched.length > 0 ? matched : images;
}
