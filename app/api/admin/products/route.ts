import { revalidateTag } from "next/cache";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { fail, handleRouteError, ok } from "@/lib/apiResponse";
import { isAdminRequest } from "@/lib/adminAuth";
import { adminProductSchema } from "@/lib/validation";
import {
  findConflictingSkus,
  uniqueProductSlug,
  variantImagesFor,
} from "@/lib/adminProducts";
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

function buildProductDoc(input: AdminProductInput, slug: string) {
  // New products default to draft; drafts are always inactive so the
  // storefront (which only filters `isActive`) never shows them.
  const status = input.status ?? "draft";
  const isActive = status === "draft" ? false : (input.isActive ?? true);
  const images = (input.images ?? []).filter(Boolean);
  const imageMeta = (input.imageMeta ?? [])
    .filter((meta) => images.includes(meta.url))
    .map((meta) => ({
      url: meta.url,
      alt: meta.alt || undefined,
      colorName: meta.colorName || undefined,
    }));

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
    images,
    imageMeta,
    status,
    collectionType: input.collectionType,
    isFeatured: input.isFeatured ?? false,
    isActive,
    variants: input.variants.map((variant) => ({
      sku: variant.sku,
      colorName: variant.colorName,
      colorHex: variant.colorHex,
      size: variant.size,
      stock: variant.stock,
      images: variantImagesFor(variant.colorName, images, imageMeta),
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

    const slug = await uniqueProductSlug(input.slug || input.name);
    const product = await Product.create(buildProductDoc(input, slug));

    revalidateTag("products");
    return ok({ product: product.toObject() }, 201);
  } catch (err) {
    return handleRouteError(err);
  }
}
