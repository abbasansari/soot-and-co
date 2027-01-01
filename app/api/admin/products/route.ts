import mongoose from "mongoose";
import { revalidateTag } from "next/cache";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { fail, handleRouteError, ok } from "@/lib/apiResponse";
import { isAdminRequest } from "@/lib/adminAuth";
import { adminProductSchema } from "@/lib/validation";
import { Product } from "@/models/Product";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type AdminProductInput = z.infer<typeof adminProductSchema>;

export async function GET(req: Request) {
  try {
    if (!isAdminRequest(req)) return fail("Unauthorized.", 401);
    await connectDB();
    const products = await Product.find({}).sort({ name: 1 }).lean();
    return ok({ products });
  } catch (err) {
    return handleRouteError(err);
  }
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/['"]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120);
}

async function uniqueSlug(base: string, excludeId?: string): Promise<string> {
  const root = slugify(base) || "product";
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
async function findConflictingSkus(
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

function buildProductDoc(input: AdminProductInput, slug: string) {
  return {
    name: input.name,
    slug,
    category: input.category,
    description: input.description,
    urduTagline: input.urduName || undefined,
    pricePkr: input.pricePkr,
    compareAtPricePkr: input.compareAtPricePkr || null,
    gsm: input.gsm || undefined,
    weave: input.weave || undefined,
    cutLength: input.cutLength || undefined,
    images: (input.images ?? []).filter(Boolean),
    collectionType: input.collectionType,
    isFeatured: input.isFeatured ?? false,
    isActive: input.isActive ?? true,
    variants: input.variants.map((variant) => ({
      sku: variant.sku,
      colorName: variant.colorName,
      colorHex: variant.colorHex,
      size: variant.size,
      stock: variant.stock,
      images: (input.images ?? []).filter(Boolean),
    })),
  };
}

export async function POST(req: Request) {
  try {
    if (!isAdminRequest(req)) return fail("Unauthorized.", 401);

    const input = adminProductSchema.parse(await req.json());
    await connectDB();

    const conflicts = await findConflictingSkus(input.variants.map((v) => v.sku));
    if (conflicts.length > 0) {
      return fail(`These SKUs already exist on another product: ${conflicts.join(", ")}.`, 409);
    }

    const slug = await uniqueSlug(input.slug || input.name);
    const product = await Product.create(buildProductDoc(input, slug));

    revalidateTag("products");
    return ok({ product: product.toObject() }, 201);
  } catch (err) {
    return handleRouteError(err);
  }
}
