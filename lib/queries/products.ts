import { unstable_cache } from "next/cache";
import { connectDB } from "@/lib/db";
import { PRODUCT_CATEGORIES } from "@/lib/validation";
import {
  Product,
  type ProductCategory as DbCategory,
  type ProductDoc,
} from "@/models/Product";
import type {
  Product as CatalogProduct,
  ProductCategory,
  ProductCollection,
  ProductCollectionKind,
  ProductVariant,
  SizeOption,
} from "@/lib/types";
import { SIZE_OPTIONS } from "@/lib/types";

const PRODUCTS_CACHE_TAG = "products";
const PRODUCTS_REVALIDATE_SECONDS = 300;

const CATEGORY_LABELS: Record<DbCategory, ProductCategory> = {
  "egyptian-cotton": "Egyptian Cotton",
  "wash-and-wear": "Summer Wash & Wear",
  "lawn-malmal": "Pure Lawn / Malmal",
  "festive-eid": "Festive & Eid",
};

export type CatalogSort = "featured" | "price-asc" | "price-desc" | "newest";

export type { ProductCollection } from "@/lib/types";

interface ProductVariantRow {
  sku: string;
  colorName: string;
  colorHex: string;
  size: string;
  stock: number;
  images?: string[];
}

interface ProductListQuery {
  category?: ProductCategory;
  collection?: ProductCollection;
  featured?: boolean;
  sort?: CatalogSort;
}

const SORTS: Record<CatalogSort, Record<string, 1 | -1>> = {
  "price-asc": { pricePkr: 1 },
  "price-desc": { pricePkr: -1 },
  featured: { isFeatured: -1, createdAt: -1 },
  newest: { createdAt: -1 },
};

function isValidCategory(category: string | undefined): category is ProductCategory {
  return !!category && (Object.values(CATEGORY_LABELS) as string[]).includes(category);
}

function splitCareNotes(careNotes: string | null | undefined): string[] {
  return careNotes
    ?.split(/\r?\n/)
    .map((note) => note.trim())
    .filter(Boolean) ?? [];
}

function toSizeOption(size: string): SizeOption {
  return (
    SIZE_OPTIONS.find(
      (option) => option.value === size || option.label === size
    ) ?? { label: size, value: size }
  );
}

function isUnstitchedSize(size: string): boolean {
  return toSizeOption(size).value === "unstitched-4.5m" || size.startsWith("Unstitched");
}

/**
 * Products created before `collectionType` existed have no stored value, so we
 * fall back to the variant sizes they actually sell. A product carrying both
 * unstitched and stitched sizes is reported as "both".
 */
function resolveCollectionType(product: ProductDoc): ProductCollectionKind {
  const sizes = (product.variants ?? []).map((variant) => variant.size);
  const hasUnstitched = sizes.some(isUnstitchedSize);
  const hasStitched = sizes.some((size) => !isUnstitchedSize(size));

  if (hasUnstitched && hasStitched) return "both";
  if (hasUnstitched) return "unstitched";
  if (hasStitched) return "stitched";

  const stored = (product as { collectionType?: string }).collectionType;
  return stored === "stitched" ? "stitched" : "unstitched";
}

function matchesCollection(
  variants: ProductVariantRow[],
  collection: ProductCollection | undefined
): boolean {
  if (!collection) return true;
  const hasUnstitched = variants.some((variant) => isUnstitchedSize(variant.size));
  const hasStitched = variants.some((variant) => !isUnstitchedSize(variant.size));
  return collection === "unstitched" ? hasUnstitched : hasStitched;
}

function toCatalogProduct(product: ProductDoc): CatalogProduct {
  const colors = new Map<
    string,
    { variant: ProductVariantRow; stock: number; sku: string }
  >();
  const sizes = new Map<string, SizeOption>();
  const images = new Set<string>();

  for (const image of (product as { images?: string[] }).images ?? []) {
    if (image) images.add(image);
  }

  for (const variant of product.variants) {
    const sizeOption = toSizeOption(variant.size);
    sizes.set(sizeOption.value, sizeOption);
    variant.images?.forEach((image) => image && images.add(image));

    const sku = variant.sku.replace(/-[^-]+$/, "");
    const existing = colors.get(variant.colorName);
    if (existing) {
      existing.stock += variant.stock;
    } else {
      colors.set(variant.colorName, { variant, stock: variant.stock, sku });
    }
  }

  const uiVariants: ProductVariant[] = Array.from(colors.values()).map(
    ({ variant, stock, sku }) => ({
      colorName: variant.colorName,
      hex: variant.colorHex,
      stock,
      sku,
    })
  );
  const totalStock = uiVariants.reduce((sum, variant) => sum + variant.stock, 0);
  const gsm = product.gsm ? Number(product.gsm) || undefined : undefined;
  const compareAtPrice = (product as { compareAtPricePkr?: number | null }).compareAtPricePkr;

  return {
    id: String(product._id),
    slug: product.slug,
    name: product.name,
    urduName: product.urduTagline ?? undefined,
    category: CATEGORY_LABELS[product.category as DbCategory],
    description: product.description,
    price: product.pricePkr,
    compareAtPrice:
      typeof compareAtPrice === "number" && compareAtPrice > product.pricePkr
        ? compareAtPrice
        : undefined,
    currency: "PKR",
    gsm,
    weightNote: gsm ? `${gsm} GSM` : undefined,
    weaveNote: (product as { weave?: string }).weave || undefined,
    cutLength: product.cutLength ?? undefined,
    collectionType: resolveCollectionType(product),
    careNotes: splitCareNotes(product.careNotes),
    variants: uiVariants,
    sizes: Array.from(sizes.values()),
    images: Array.from(images),
    createdAt: product.createdAt,
    stockStatus:
      totalStock <= 0
        ? "out-of-stock"
        : totalStock <= 10
          ? "low-stock"
          : "in-stock",
  };
}

const fetchProducts = unstable_cache(
  async (query: ProductListQuery): Promise<CatalogProduct[]> => {
    await connectDB();

    const filter: Record<string, unknown> = { isActive: true };
    if (query.category) {
      const dbCategory = (
        PRODUCT_CATEGORIES as readonly string[]
      ).find((category) => CATEGORY_LABELS[category as DbCategory] === query.category);
      if (!dbCategory) return [];
      filter.category = dbCategory;
    }
    if (query.featured) filter.isFeatured = true;

    const sort = SORTS[query.sort ?? "featured"] ?? SORTS.featured;
    const products = (await Product.find(filter).sort(sort).lean()) as unknown as ProductDoc[];

    return products
      .filter((product) => matchesCollection(product.variants, query.collection))
      .map(toCatalogProduct);
  },
  ["catalog-products"],
  { revalidate: PRODUCTS_REVALIDATE_SECONDS, tags: [PRODUCTS_CACHE_TAG] }
);

export async function getCachedProducts(query: ProductListQuery = {}): Promise<CatalogProduct[]> {
  return fetchProducts({
    category: isValidCategory(query.category) ? query.category : undefined,
    collection: query.collection,
    featured: query.featured,
    sort: query.sort ?? "featured",
  });
}

const fetchProductBySlug = unstable_cache(
  async (slug: string): Promise<CatalogProduct | null> => {
    await connectDB();
    const product = (await Product.findOne({
      slug,
      isActive: true,
    }).lean()) as unknown as ProductDoc | null;

    return product ? toCatalogProduct(product) : null;
  },
  ["catalog-product"],
  { revalidate: PRODUCTS_REVALIDATE_SECONDS, tags: [PRODUCTS_CACHE_TAG] }
);

export async function getCachedProductBySlug(slug: string): Promise<CatalogProduct | null> {
  return fetchProductBySlug(slug.trim().toLowerCase());
}

export async function getCachedCollectionProducts(
  collection: ProductCollection
): Promise<CatalogProduct[]> {
  return getCachedProducts({ collection, sort: "featured" });
}

export async function getCachedRelatedProducts(
  product: CatalogProduct,
  limit = 4
): Promise<CatalogProduct[]> {
  const products = await getCachedProducts({ sort: "featured" });
  return products
    .filter((candidate) => candidate.id !== product.id)
    .sort((a, b) =>
      a.category === product.category ? -1 : b.category === product.category ? 1 : 0
    )
    .slice(0, limit);
}
