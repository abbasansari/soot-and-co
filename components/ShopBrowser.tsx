"use client";

import { useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import ProductCard from "@/components/ProductCard";
import type { CatalogSort } from "@/lib/queries/products";
import type { Product, ProductCategory } from "@/lib/types";

const CATEGORIES: (ProductCategory | "All")[] = [
  "All",
  "Egyptian Cotton",
  "Summer Wash & Wear",
  "Pure Lawn / Malmal",
  "Festive & Eid",
];

type CutFilter = "all" | "unstitched" | "stitched";
type SortKey = CatalogSort;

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

const QUICK_CATEGORY_PILLS: ProductCategory[] = [
  "Egyptian Cotton",
  "Summer Wash & Wear",
  "Pure Lawn / Malmal",
];

function isUnstitched(product: Product): boolean {
  return product.sizes.some((size) => size.value === "unstitched-4.5m");
}

function isStitched(product: Product): boolean {
  return product.sizes.some((size) => size.value !== "unstitched-4.5m");
}

interface ShopBrowserProps {
  products: Product[];
  category: ProductCategory | "All";
  cut: CutFilter;
  sort: SortKey;
}

export default function ShopBrowser({
  products,
  category,
  cut,
  sort,
}: ShopBrowserProps) {
  const router = useRouter();
  const filteredProducts = useMemo(() => {
    let list = [...products];
    if (category !== "All") {
      list = list.filter((product) => product.category === category);
    }
    if (cut === "unstitched") list = list.filter(isUnstitched);
    if (cut === "stitched") list = list.filter(isStitched);

    if (sort === "price-asc") {
      list.sort((a, b) => a.price - b.price);
    } else if (sort === "price-desc") {
      list.sort((a, b) => b.price - a.price);
    } else if (sort === "newest") {
      list.sort((a, b) => {
        const aTime = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const bTime = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return bTime - aTime;
      });
    }

    return list;
  }, [category, cut, products, sort]);

  function filterHref(nextCategory: ProductCategory | "All", nextCut: CutFilter, nextSort: SortKey) {
    const params = new URLSearchParams();
    if (nextCategory !== "All") params.set("category", nextCategory);
    if (nextCut !== "all") params.set("cut", nextCut);
    if (nextSort !== "featured") params.set("sort", nextSort);
    const query = params.toString();
    return query ? `/shop?${query}` : "/shop";
  }

  return (
    <div>
      {/* Category pills */}
      <nav aria-label="Filter by category" className="flex flex-wrap justify-center gap-2">
        {CATEGORIES.map((item) => {
          const active = item === category;
          return (
            <Link
              key={item}
              href={filterHref(item, cut, sort)}
              scroll={false}
              aria-current={active ? "true" : undefined}
              className={`rounded-full border px-4 py-2 text-xs sm:text-sm font-medium tracking-wide transition-colors ${
                active
                  ? "bg-bottle text-kora border-bottle"
                  : "bg-transparent text-charcoal/75 border-brass/40 hover:border-bottle hover:text-bottle"
              }`}
            >
              {item}
            </Link>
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
          {CUT_OPTIONS.map((option) => (
            <Link
              key={option.value}
              href={filterHref(category, option.value, sort)}
              scroll={false}
              aria-current={cut === option.value ? "true" : undefined}
              className={`px-4 py-2 text-xs sm:text-sm font-medium transition-colors ${
                cut === option.value
                  ? "bg-bottle text-kora"
                  : "bg-transparent text-charcoal/70 hover:bg-sand"
              } ${option.value !== "all" ? "border-l border-brass/40" : ""}`}
            >
              {option.label}
            </Link>
          ))}
        </div>

        <label className="flex items-center gap-2 text-sm text-charcoal/70 self-start sm:self-auto">
          <span className="whitespace-nowrap">Sort</span>
          <select
            value={sort}
            onChange={(event) => {
              const nextSort = event.target.value as SortKey;
              router.push(filterHref(category, cut, nextSort), { scroll: false });
            }}
            className="rounded-md border border-brass/40 bg-kora px-3 py-2 text-sm text-charcoal focus:outline-none focus:ring-1 focus:ring-bottle"
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <p className="mt-6 text-xs text-charcoal/50">
        {filteredProducts.length} {filteredProducts.length === 1 ? "piece" : "pieces"}
        {category !== "All" ? ` in ${category}` : ""}
      </p>

      {/* Grid */}
      {filteredProducts.length === 0 ? (
        <div className="mt-10 rounded-lg border border-brass/30 bg-sand/50 px-6 py-16 text-center">
          <p className="font-serif text-2xl text-charcoal">No pieces match your filters</p>
          <p className="mt-2 text-sm text-charcoal/60">
            Try a different fabric or reset everything to see the full collection.
          </p>
          <Link
            href="/shop"
            className="mt-6 inline-block rounded-md bg-bottle text-kora px-6 py-3 text-sm font-medium tracking-wide hover:bg-bottle/90 transition-colors"
          >
            Reset Filters
          </Link>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
            <span className="text-xs text-charcoal/50">Quick jumps:</span>
            {QUICK_CATEGORY_PILLS.map((item) => (
              <Link
                key={item}
                href={filterHref(item, "all", "featured")}
                scroll={false}
                className="rounded-full border border-brass/40 px-3.5 py-1.5 text-xs font-medium text-charcoal/75 transition-colors hover:border-bottle hover:text-bottle"
              >
                {item}
              </Link>
            ))}
          </div>
        </div>
      ) : (
        <ul className="mt-6 grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-x-4 sm:gap-x-6 gap-y-10">
          {filteredProducts.map((product) => (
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
