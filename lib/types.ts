export type ProductCategory =
  | "Egyptian Cotton"
  | "Summer Wash & Wear"
  | "Pure Lawn / Malmal"
  | "Festive & Eid";

export type ProductCollection = "unstitched" | "stitched";
/** "both" means the product sells unstitched and stitched sizes together. */
export type ProductCollectionKind = ProductCollection | "both";

export interface ProductVariant {
  colorName: string;
  hex: string;
  stock: number;
  sku: string;
}

export interface SizeOption {
  label: string;
  value: string;
}

export const SIZE_OPTIONS: SizeOption[] = [
  { label: "Unstitched 4.5m", value: "unstitched-4.5m" },
  { label: "S", value: "S" },
  { label: "M", value: "M" },
  { label: "L", value: "L" },
  { label: "XL", value: "XL" },
];

/** Maps a cart size value to the SKU suffix used by the API/DB (one variant per color × size). */
export const SIZE_SKU_CODES: Record<string, string> = {
  "unstitched-4.5m": "U45",
  S: "S",
  M: "M",
  L: "L",
  XL: "XL",
};

export function skuForSize(baseSku: string, sizeValue: string): string {
  const code = SIZE_SKU_CODES[sizeValue] ?? sizeValue.toUpperCase();
  return `${baseSku}-${code}`;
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
}
