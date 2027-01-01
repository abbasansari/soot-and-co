import { mockProducts } from "./mockProducts";
import type { Product } from "./types";

export type ProductCollection = "unstitched" | "stitched";

const UNSTITCHED_SIZE_VALUE = "unstitched-4.5m";

function hasUnstitchedCut(product: Product): boolean {
  return product.sizes.some((size) => size.value === UNSTITCHED_SIZE_VALUE);
}

function hasStitchedCut(product: Product): boolean {
  return product.sizes.some((size) => size.value !== UNSTITCHED_SIZE_VALUE);
}

export async function getCollectionProducts(
  collection: ProductCollection
): Promise<Product[]> {
  const products = mockProducts.filter((product) =>
    collection === "unstitched" ? hasUnstitchedCut(product) : hasStitchedCut(product)
  );

  return [...products];
}
