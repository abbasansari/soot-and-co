import type { Product } from "./types";
import { getCachedProducts, type ProductCollection } from "./queries/products";

export type { ProductCollection };

export async function getCollectionProducts(
  collection: ProductCollection
): Promise<Product[]> {
  return getCachedProducts({ collection, sort: "featured" });
}
