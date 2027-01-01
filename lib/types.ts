export type ProductCategory =
  | "Egyptian Cotton"
  | "Summer Wash & Wear"
  | "Pure Lawn / Malmal"
  | "Festive & Eid";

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
  cutLength?: string;
  careNotes: string[];
  variants: ProductVariant[];
  sizes: SizeOption[];
  images: string[];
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
