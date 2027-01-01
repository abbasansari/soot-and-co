"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import ProductCard from "@/components/ProductCard";
import { mockProducts } from "@/lib/mockProducts";
import type { Product, ProductCategory } from "@/lib/types";

const CATEGORIES: (ProductCategory | "All")[] = [
  "All",
  "Egyptian Cotton",
  "Summer Wash & Wear",
  "Pure Lawn / Malmal",
  "Festive & Eid",
];

type CutFilter = "all" | "unstitched" | "stitched";
type SortKey = "featured" | "price-asc" | "price-desc" | "newest";

const CUT_OPTIONS: { value: CutFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "unstitched", label: "Unstitched" },
  { value: "stitched", label: "Stitched" },
];

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: "featured", label: "Featured" },
  { value: "price-asc", label: "Price: Low to High" },
  { value: "price-desc", label: "Price: High to Low" },
  { value: "newest", label: "Newest" },
];

function isUnstitched(p: Product): boolean {
  return p.sizes.some((s) => s.value === "unstitched-4.5m");
}

function isStitched(p: Product): boolean {
  return p.sizes.some((s) => s.value !== "unstitched-4.5m");
}

export default function ShopBrowser() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const categoryParam = searchParams.get("category");
  const activeCategory = (CATEGORIES as string[]).includes(categoryParam ?? "")
    ? (categoryParam as ProductCategory | "All")
    : "All";

  const [cut, setCut] = useState<CutFilter>("all");
  const [sort, setSort] = useState<SortKey>("featured");

  const products = useMemo(() => {
    let list = [...mockProducts];

    if (activeCategory !== "All") {
      list = list.filter((p) => p.category === activeCategory);
    }
    if (cut === "unstitched") list = list.filter(isUnstitched);
    if (cut === "stitched") list = list.filter(isStitched);

    switch (sort) {
      case "price-asc":
        list.sort((a, b) => a.price - b.price);
        break;
      case "price-desc":
        list.sort((a, b) => b.price - a.price);
        break;
      case "newest":
        list.reverse();
        break;
    }
    return list;
  }, [activeCategory, cut, sort]);

  function selectCategory(cat: ProductCategory | "All") {
    const params = new URLSearchParams(searchParams.toString());
    if (cat === "All") params.delete("category");
    else params.set("category", cat);
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  function resetFilters() {
    setCut("all");
    setSort("featured");
    router.replace(pathname, { scroll: false });
  }

  return (
    <div>
      {/* Category pills */}
      <nav aria-label="Filter by category" className="flex flex-wrap justify-center gap-2">
        {CATEGORIES.map((cat) => {
          const active = cat === activeCategory;
          return (
            <button
              key={cat}
              onClick={() => selectCategory(cat)}
              aria-pressed={active}
              className={`rounded-full border px-4 py-2 text-xs sm:text-sm font-medium tracking-wide transition-colors ${
                active
                  ? "bg-bottle text-kora border-bottle"
                  : "bg-transparent text-charcoal/75 border-brass/40 hover:border-bottle hover:text-bottle"
              }`}
            >
              {cat}
            </button>
          );
        })}
      </nav>

      {/* Filter & sort bar */}
      <div className="mt-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div
          role="group"
          aria-label="Filter by cut"
          className="inline-flex rounded-md border border-brass/40 overflow-hidden self-start"
        >
          {CUT_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              onClick={() => setCut(opt.value)}
              aria-pressed={cut === opt.value}
              className={`px-4 py-2 text-xs sm:text-sm font-medium transition-colors ${
                cut === opt.value
                  ? "bg-bottle text-kora"
                  : "bg-transparent text-charcoal/70 hover:bg-sand"
              } ${opt.value !== "all" ? "border-l border-brass/40" : ""}`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <label className="flex items-center gap-2 text-sm text-charcoal/70 self-start sm:self-auto">
          <span className="whitespace-nowrap">Sort</span>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as SortKey)}
            className="rounded-md border border-brass/40 bg-kora px-3 py-2 text-sm text-charcoal focus:outline-none focus:ring-1 focus:ring-bottle"
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <p className="mt-6 text-xs text-charcoal/50">
        {products.length} {products.length === 1 ? "piece" : "pieces"}
        {activeCategory !== "All" ? ` in ${activeCategory}` : ""}
      </p>

      {/* Grid */}
      {products.length === 0 ? (
        <div className="mt-10 rounded-lg border border-brass/30 bg-sand/50 px-6 py-16 text-center">
          <p className="font-serif text-2xl text-charcoal">No pieces match your filters</p>
          <p className="mt-2 text-sm text-charcoal/60">
            Try a different fabric or reset everything to see the full collection.
          </p>
          <button
            onClick={resetFilters}
            className="mt-6 rounded-md bg-bottle text-kora px-6 py-3 text-sm font-medium tracking-wide hover:bg-bottle/90 transition-colors"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <ul className="mt-6 grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-x-4 sm:gap-x-6 gap-y-10">
          {products.map((product) => (
            <li key={product.id}>
              <ProductCard product={product} />
            </li>
          ))}
        </ul>
      )}

      <p className="mt-12 text-center text-xs text-charcoal/50">
        Looking for something specific?{" "}
        <Link href="/coming-soon" className="text-bottle underline underline-offset-2">
          Join the waitlist
        </Link>{" "}
        or chat with us on WhatsApp.
      </p>
    </div>
  );
}
