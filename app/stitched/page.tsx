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
  "Shop Soot & Co. ready-to-wear stitched shalwar kameez in S–XL. Precision-cut in Gujrat with reinforced seams, breathable collars, and clean button plackets.";

export const metadata: Metadata = {
  title: "Stitched Collection",
  description: DESCRIPTION,
  openGraph: {
    title: `Stitched Collection | ${BRAND.name}`,
    description: DESCRIPTION,
    url: `https://${BRAND.domain}/stitched`,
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

export default async function StitchedPage({
  searchParams,
}: {
  searchParams: CollectionSearchParams;
}) {
  const params = await searchParams;
  const category = CATEGORIES.find((value) => value === params.category) ?? "All";
  const sort = SORTS.find((value) => value === params.sort) ?? "featured";
  const size = params.size?.trim() || "all";
  const color = params.color?.trim() || "all";

  const products = await getCollectionProducts("stitched");

  return (
    <div className="flex-1 w-full">
      <Breadcrumbs
        items={[{ label: "Shop", href: "/shop" }, { label: "Stitched" }]}
      />
      <div className="mx-auto w-full max-w-6xl px-4 pb-14 pt-4 sm:px-6">
        <CollectionHeader
          eyebrow="Stitched Collection"
          title="Stitched to Wear —"
          accent="Ready for Summer ’27"
          urdu="سٹچڈ کلیکشن"
          note="Precision-cut in Gujrat with reinforced seams, breathable collars, and clean button plackets."
        />

        <div className="mt-8 sm:mt-10">
          <CollectionBrowser
            products={products}
            basePath="/stitched"
            category={category}
            size={size}
            color={color}
            sort={sort}
            showSizeFilter
          />
        </div>

        <CollectionGuideCard
          title="Check fit & fabric notes"
          description="Review GSM, care instructions, and size guidance before choosing your stitched piece."
        />
      </div>
    </div>
  );
}
