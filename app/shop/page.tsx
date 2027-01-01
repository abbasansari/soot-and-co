import { Suspense } from "react";
import ShopBrowser from "@/components/ShopBrowser";
import { getCachedProducts } from "@/lib/queries/products";
import type { ProductCategory } from "@/lib/types";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Shop the Collection",
  description:
    "Browse Soot & Co. summer menswear — Egyptian cotton, wash & wear, pure lawn, and festive suits. Unstitched & stitched, delivered nationwide across Pakistan.",
};

type ShopSearchParams = Promise<{
  category?: string;
  cut?: string;
  sort?: string;
}>;

const CATEGORIES: ProductCategory[] = [
  "Egyptian Cotton",
  "Summer Wash & Wear",
  "Pure Lawn / Malmal",
  "Festive & Eid",
];
const CUTS = ["all", "unstitched", "stitched"] as const;
const SORTS = ["featured", "price-asc", "price-desc", "newest"] as const;

export default async function ShopPage({
  searchParams,
}: {
  searchParams: ShopSearchParams;
}) {
  const params = await searchParams;
  const category = CATEGORIES.find((value) => value === params.category) ?? "All";
  const cut = CUTS.find((value) => value === params.cut) ?? "all";
  const sort = SORTS.find((value) => value === params.sort) ?? "featured";
  const products = await getCachedProducts({
    category: category === "All" ? undefined : category,
    collection: cut === "all" ? undefined : cut,
    sort,
  });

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
        <ShopBrowser products={products} category={category} cut={cut} sort={sort} />
      </Suspense>
    </main>
  );
}
