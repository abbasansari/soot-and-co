import type { Metadata } from "next";
import CollectionBrowser from "@/components/CollectionBrowser";
import CollectionGuideCard from "@/components/CollectionGuideCard";
import CollectionHeader from "@/components/CollectionHeader";
import { getCollectionProducts } from "@/lib/collections";
import { BRAND } from "@/lib/constants";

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

export default async function StitchedPage() {
  const products = await getCollectionProducts("stitched");

  return (
    <div className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
      <CollectionHeader
        eyebrow="Stitched Collection"
        title="Stitched to Wear —"
        accent="Ready for Summer ’27"
        urdu="سٹچڈ کلیکشن"
        note="Precision-cut in Gujrat with reinforced seams, breathable collars, and clean button plackets."
      />

      <div className="mt-8 sm:mt-10">
        <CollectionBrowser products={products} showSizeFilter />
      </div>

      <CollectionGuideCard
        title="Check fit & fabric notes"
        description="Review GSM, care instructions, and size guidance before choosing your stitched piece."
      />
    </div>
  );
}
