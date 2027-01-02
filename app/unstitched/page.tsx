import type { Metadata } from "next";
import Breadcrumbs from "@/components/Breadcrumbs";
import CollectionBrowser from "@/components/CollectionBrowser";
import CollectionGuideCard from "@/components/CollectionGuideCard";
import CollectionHeader from "@/components/CollectionHeader";
import { getCollectionProducts } from "@/lib/collections";
import type { CatalogSort } from "@/lib/queries/products";
import { BRAND } from "@/lib/constants";
import type { ProductCategory } from "@/lib/types";

const DESCRIPTION =
  "Shop Soot & Co. unstitched 4.5m suits in Egyptian cotton, wash & wear, pure lawn, and festive weaves. Pre-shrunk, colorfast fabric tailored to your fit.";

export const metadata: Metadata = {
  title: "Unstitched Collection",
  description: DESCRIPTION,
  openGraph: {
    title: `Unstitched Collection | ${BRAND.name}`,
    description: DESCRIPTION,
    url: `https://${BRAND.domain}/unstitched`,
    type: "website",
  },
};

const CATEGORIES: ProductCategory[] = [
  "Egyptian Cotton",
  "Summer Wash & Wear",
  "Pure Lawn / Malmal",
  "Festive & Eid",
];
const SORTS: CatalogSort[] = ["featured", "price-asc", "price-desc", "newest"];

type CollectionSearchParams = Promise<{
  category?: string;
  size?: string;
  color?: string;
  sort?: string;
}>;

export default async function UnstitchedPage({
  searchParams,
}: {
  searchParams: CollectionSearchParams;
}) {
  const params = await searchParams;
  const category = CATEGORIES.find((value) => value === params.category) ?? "All";
  const sort = SORTS.find((value) => value === params.sort) ?? "featured";
  const size = params.size?.trim() || "all";
  const color = params.color?.trim() || "all";

  const products = await getCollectionProducts("unstitched");

  return (
    <div className="flex-1 w-full">
      <Breadcrumbs
        items={[{ label: "Shop", href: "/shop" }, { label: "Unstitched" }]}
      />
      <div className="mx-auto w-full max-w-6xl px-4 pb-14 pt-4 sm:px-6">
        <CollectionHeader
          eyebrow="Unstitched Collection"
          title="Unstitched 4.5m —"
          accent="Tailored to Your Fit"
          urdu="ان سٹچڈ کلیکشن"
          note="Every suit comes with 4.5 meters of pre-shrunk, colorfast fabric — ample for up to XXL."
        />

        <div className="mt-8 sm:mt-10">
          <CollectionBrowser
            products={products}
            basePath="/unstitched"
            category={category}
            size={size}
            color={color}
            sort={sort}
          />
        </div>

        <CollectionGuideCard
          title="Need GSM & care details?"
          description="See how Egyptian cotton, wash & wear, pure lawn, and festive blends behave in Pakistan's summer heat."
        />
      </div>
    </div>
  );
}
