import type { Metadata } from "next";
import CollectionBrowser from "@/components/CollectionBrowser";
import CollectionGuideCard from "@/components/CollectionGuideCard";
import CollectionHeader from "@/components/CollectionHeader";
import { getCollectionProducts } from "@/lib/collections";
import { BRAND } from "@/lib/constants";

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

export default async function UnstitchedPage() {
  const products = await getCollectionProducts("unstitched");

  return (
    <div className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
      <CollectionHeader
        eyebrow="Unstitched Collection"
        title="Unstitched 4.5m —"
        accent="Tailored to Your Fit"
        urdu="ان سٹچڈ کلیکشن"
        note="Every suit comes with 4.5 meters of pre-shrunk, colorfast fabric — ample for up to XXL."
      />

      <div className="mt-8 sm:mt-10">
        <CollectionBrowser products={products} />
      </div>

      <CollectionGuideCard
        title="Need GSM & care details?"
        description="See how Egyptian cotton, wash & wear, pure lawn, and festive blends behave in Pakistan's summer heat."
      />
    </div>
  );
}
