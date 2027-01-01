import { Suspense } from "react";
import ShopBrowser from "@/components/ShopBrowser";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Shop the Collection",
  description:
    "Browse Soot & Co. summer menswear — Egyptian cotton, wash & wear, pure lawn, and festive suits. Unstitched & stitched, delivered nationwide across Pakistan.",
};

export default function ShopPage() {
  return (
    <main className="flex-1 w-full max-w-6xl mx-auto px-6 py-12 sm:py-16">
      <div className="text-center mb-10">
        <p className="text-xs font-medium tracking-[0.25em] uppercase text-brass mb-2">
          Summer ’27 Collection
        </p>
        <h1 className="font-serif text-4xl sm:text-5xl text-charcoal">The Collection</h1>
        <p className="mt-3 text-sm text-charcoal/65 max-w-lg mx-auto">
          Filter by fabric, cut, and sort by price — every piece is cut and finished in
          Gujrat, Punjab.
        </p>
      </div>

      <Suspense>
        <ShopBrowser />
      </Suspense>
    </main>
  );
}
