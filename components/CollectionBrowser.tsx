"use client";

import { useMemo, useState } from "react";
import { ArrowUpDown, Ruler } from "lucide-react";
import ProductCard from "@/components/ProductCard";
import SizeGuideModal from "@/components/SizeGuideModal";
import type { Product, ProductCategory } from "@/lib/types";

const CATEGORIES: (ProductCategory | "All")[] = [
  "All",
  "Egyptian Cotton",
  "Summer Wash & Wear",
  "Pure Lawn / Malmal",
  "Festive & Eid",
];

const QUICK_CATEGORY_PILLS: ProductCategory[] = [
  "Egyptian Cotton",
  "Summer Wash & Wear",
  "Pure Lawn / Malmal",
];

const SIZE_OPTIONS = ["S", "M", "L", "XL"] as const;

type SortKey = "featured" | "price-asc" | "price-desc";

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: "featured", label: "Featured" },
  { value: "price-asc", label: "Price: Low to High" },
  { value: "price-desc", label: "Price: High to Low" },
];

interface CollectionBrowserProps {
  products: Product[];
  showSizeFilter?: boolean;
}

export default function CollectionBrowser({
  products,
  showSizeFilter = false,
}: CollectionBrowserProps) {
  const [category, setCategory] = useState<ProductCategory | "All">("All");
  const [size, setSize] = useState<(typeof SIZE_OPTIONS)[number] | "all">("all");
  const [sort, setSort] = useState<SortKey>("featured");
  const [guideOpen, setGuideOpen] = useState(false);

  const filteredProducts = useMemo(() => {
    let list = [...products];

    if (category !== "All") {
      list = list.filter((product) => product.category === category);
    }

    if (showSizeFilter && size !== "all") {
      list = list.filter((product) =>
        product.sizes.some((option) => option.value === size)
      );
    }

    if (sort === "price-asc") {
      list.sort((a, b) => a.price - b.price);
    } else if (sort === "price-desc") {
      list.sort((a, b) => b.price - a.price);
    }

    return list;
  }, [category, products, showSizeFilter, size, sort]);

  function resetFilters() {
    setCategory("All");
    setSize("all");
    setSort("featured");
  }

  return (
    <div>
      <nav aria-label="Filter by category" className="flex flex-wrap gap-2">
        {CATEGORIES.map((item) => {
          const active = item === category;
          return (
            <button
              key={item}
              type="button"
              onClick={() => setCategory(item)}
              aria-pressed={active}
              className={`min-h-11 rounded-full border px-4 py-2 text-xs sm:text-sm font-medium tracking-wide transition-colors ${
                active
                  ? "bg-bottle text-kora border-bottle"
                  : "bg-transparent text-charcoal/75 border-brass/40 hover:border-bottle hover:text-bottle"
              }`}
            >
              {item}
            </button>
          );
        })}
      </nav>

      <div className="mt-6 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        {showSizeFilter ? (
          <div>
            <p className="mb-2 text-xs font-medium tracking-[0.18em] uppercase text-charcoal/50">
              Size availability
            </p>
            <div
              role="group"
              aria-label="Filter by size"
              className="flex gap-2 overflow-x-auto pb-1"
            >
              {["all", ...SIZE_OPTIONS].map((option) => {
                const active = size === option;
                const label = option === "all" ? "All Sizes" : option;
                return (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setSize(option as typeof size)}
                    aria-pressed={active}
                    className={`min-h-11 min-w-11 shrink-0 rounded-md border px-4 py-2 text-sm font-medium transition-colors ${
                      active
                        ? "bg-bottle text-kora border-bottle"
                        : "border-brass/40 text-charcoal/75 hover:border-bottle hover:text-bottle"
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div />
        )}

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <label className="flex items-center gap-2 text-sm text-charcoal/70">
            <span className="flex items-center gap-1.5 whitespace-nowrap">
              <ArrowUpDown className="h-4 w-4" aria-hidden="true" />
              Sort
            </span>
            <select
              value={sort}
              onChange={(event) => setSort(event.target.value as SortKey)}
              className="min-h-11 rounded-md border border-brass/40 bg-kora px-3 py-2 text-sm text-charcoal focus:outline-none focus:ring-1 focus:ring-bottle"
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>

          {showSizeFilter && (
            <button
              type="button"
              onClick={() => setGuideOpen(true)}
              className="flex min-h-11 items-center justify-center gap-2 rounded-md border border-bottle/35 px-4 py-2 text-sm font-medium text-bottle transition-colors hover:bg-bottle hover:text-kora"
            >
              <Ruler className="h-4 w-4" aria-hidden="true" />
              View Size Chart
            </button>
          )}
        </div>
      </div>

      <p className="mt-6 text-xs text-charcoal/50" aria-live="polite">
        {filteredProducts.length}{" "}
        {filteredProducts.length === 1 ? "piece" : "pieces"}
        {category !== "All" ? ` in ${category}` : ""}
        {showSizeFilter && size !== "all" ? ` · size ${size}` : ""}
      </p>

      {filteredProducts.length === 0 ? (
        <div className="mt-8 rounded-lg border border-brass/30 bg-sand/50 px-6 py-14 text-center">
          <p className="font-serif text-2xl text-charcoal">
            No pieces match your filters
          </p>
          <p className="mt-2 text-sm text-charcoal/60">
            Try another size or reset the collection to see everything again.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-6 min-h-11 rounded-md bg-bottle px-6 py-3 text-sm font-medium tracking-wide text-kora transition-colors hover:bg-bottle/90"
          >
            Reset Filters
          </button>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
            <span className="text-xs text-charcoal/50">Quick jumps:</span>
            {QUICK_CATEGORY_PILLS.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setCategory(item)}
                className="min-h-9 rounded-full border border-brass/40 px-3.5 py-1.5 text-xs font-medium text-charcoal/75 transition-colors hover:border-bottle hover:text-bottle"
              >
                {item}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <ul className="mt-6 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 md:grid-cols-3 xl:grid-cols-4">
          {filteredProducts.map((product) => (
            <li key={product.id}>
              <ProductCard product={product} />
            </li>
          ))}
        </ul>
      )}

      <SizeGuideModal open={guideOpen} onClose={() => setGuideOpen(false)} />
    </div>
  );
}
