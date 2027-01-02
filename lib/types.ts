export type ProductCategory =
  | "Egyptian Cotton"
  | "Summer Wash & Wear"
  | "Pure Lawn / Malmal"
  | "Festive & Eid";

export type ProductCollection = "unstitched" | "stitched";
/** "both" means the product sells unstitched and stitched sizes together. */
export type ProductCollectionKind = ProductCollection | "both";

export interface SizeOption {
  label: string;
  value: string;
}

/** One live sellable row for a color: exact SKU + stock for a given size. */
export interface VariantSizeStock {
  size: SizeOption;
  sku: string;
  stock: number;
}

export interface ProductVariant {
  colorName: string;
  hex: string;
  stock: number;
  sku: string;
  /**
   * Per-size rows for this color (color × size variants). Absent on bundled
   * fixture data — use `variantSizeRows()` which derives them instead.
   */
  sizes?: VariantSizeStock[];
  /** Color-specific imagery; the first entry is used for swatch switching. */
  images?: string[];
}

export const SIZE_OPTIONS: SizeOption[] = [
  { label: "Unstitched 4.5m", value: "unstitched-4.5m" },
  { label: "Unstitched 4.75m", value: "unstitched-4.75m" },
  { label: "S", value: "S" },
  { label: "M", value: "M" },
  { label: "L", value: "L" },
  { label: "XL", value: "XL" },
];

/** Maps a cart size value to the SKU suffix used by the API/DB (one variant per color × size). */
export const SIZE_SKU_CODES: Record<string, string> = {
  "unstitched-4.5m": "U45",
  "unstitched-4.75m": "U475",
  S: "S",
  M: "M",
  L: "L",
  XL: "XL",
};

export function skuForSize(baseSku: string, sizeValue: string): string {
  const code = SIZE_SKU_CODES[sizeValue] ?? sizeValue.toUpperCase();
  return `${baseSku}-${code}`;
}

/** True for unstitched cut sizes (4.5m, 4.75m, …) regardless of label formatting. */
export function isUnstitchedSizeValue(value: string): boolean {
  return value.toLowerCase().startsWith("unstitched");
}

/** Canonical display order for size options; unknown values sort last. */
export function compareSizeOptions(a: SizeOption, b: SizeOption): number {
  const order = SIZE_OPTIONS.map((option) => option.value);
  const ai = order.indexOf(a.value);
  const bi = order.indexOf(b.value);
  if (ai === -1 && bi === -1) return a.label.localeCompare(b.label);
  if (ai === -1) return 1;
  if (bi === -1) return -1;
  return ai - bi;
}

/**
 * Per-size rows for a color variant. Live catalog products carry them on
 * `variant.sizes`; fixtures/older records are expanded from `product.sizes`
 * and the reconstructed SKU.
 */
export function variantSizeRows(
  product: Product,
  variant: ProductVariant
): VariantSizeStock[] {
  if (variant.sizes && variant.sizes.length > 0) {
    return [...variant.sizes].sort((a, b) => compareSizeOptions(a.size, b.size));
  }
  return product.sizes.map((size) => ({
    size,
    sku: skuForSize(variant.sku, size.value),
    stock: variant.stock,
  }));
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  urduName?: string;
  category: ProductCategory;
  description: string;
  price: number; // PKR
  compareAtPrice?: number; // PKR, for sale items
  currency: "PKR";
  gsm?: number;
  weightNote?: string;
  weaveNote?: string;
  cutLength?: string;
  collectionType?: ProductCollectionKind;
  careNotes: string[];
  variants: ProductVariant[];
  sizes: SizeOption[];
  images: string[];
  createdAt?: Date;
  badge?: "Best Seller" | "New Drop" | "Sale" | "Limited";
  stockStatus?: "in-stock" | "low-stock" | "out-of-stock";
}

export interface CartItem {
  key: string; // productId:variantColor:size
  productId: string;
  slug: string;
  name: string;
  image?: string;
  variantColor: string;
  variantHex: string;
  sku: string;
  size: string;
  quantity: number;
  unitPrice: number; // PKR snapshot
  /** Stock ceiling for this color × size at add-to-bag time; steppers clamp to it. */
  maxStock?: number;
}
