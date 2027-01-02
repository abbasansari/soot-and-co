"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUpDown, Ruler, X } from "lucide-react";
import ProductCard from "@/components/ProductCard";
import SizeGuideModal from "@/components/SizeGuideModal";
import type { CatalogSort } from "@/lib/queries/products";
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

type SortKey = CatalogSort;

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: "featured", label: "Featured" },
  { value: "price-asc", label: "Price: Low to High" },
  { value: "price-desc", label: "Price: High to Low" },
  { value: "newest", label: "Newest" },
];

const chipCls =
  "inline-flex min-h-9 items-center gap-1.5 rounded-full border border-bottle/40 bg-bottle/5 px-3.5 text-xs font-medium text-bottle transition-colors hover:bg-bottle/10";

interface CollectionBrowserProps {
  products: Product[];
  /** Route base ("/unstitched" or "/stitched") used to build shareable URLs. */
  basePath: "/unstitched" | "/stitched";
  category: ProductCategory | "All";
  size: string;
  color: string;
  sort: SortKey;
  showSizeFilter?: boolean;
}

export default function CollectionBrowser({
  products,
  basePath,
  category,
  size,
  color,
  sort,
  showSizeFilter = false,
}: CollectionBrowserProps) {
  const router = useRouter();
  const [guideOpen, setGuideOpen] = useState(false);

  const { sizeOptions, colorOptions } = useMemo(() => {
    const sizes = new Map<string, string>();
    const colors = new Map<string, string>();
    for (const product of products) {
      for (const option of product.sizes) sizes.set(option.value, option.label);
      for (const variant of product.variants) colors.set(variant.colorName, variant.hex);
    }
    return {
      sizeOptions: Array.from(sizes, ([value, label]) => ({ value, label })),
      colorOptions: Array.from(colors, ([name, hex]) => ({ name, hex })),
    };
  }, [products]);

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
    if (color !== "all") {
      list = list.filter((product) =>
        product.variants.some((variant) => variant.colorName === color)
      );
    }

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
  }, [category, products, showSizeFilter, size, color, sort]);

  function filterHref(overrides: {
    category?: ProductCategory | "All";
    size?: string;
    color?: string;
    sort?: SortKey;
  }) {
    const next = {
      category: overrides.category ?? category,
      size: overrides.size ?? size,
      color: overrides.color ?? color,
      sort: overrides.sort ?? sort,
    };
    const params = new URLSearchParams();
    if (next.category !== "All") params.set("category", next.category);
    if (showSizeFilter && next.size !== "all") params.set("size", next.size);
    if (next.color !== "all") params.set("color", next.color);
    if (next.sort !== "featured") params.set("sort", next.sort);
    const query = params.toString();
    return query ? `${basePath}?${query}` : basePath;
  }

  const activeChips: { label: string; href: string }[] = [];
  if (category !== "All")
    activeChips.push({ label: `Fabric: ${category}`, href: filterHref({ category: "All" }) });
  if (showSizeFilter && size !== "all")
    activeChips.push({
      label: `Size: ${sizeOptions.find((o) => o.value === size)?.label ?? size}`,
      href: filterHref({ size: "all" }),
    });
  if (color !== "all")
    activeChips.push({ label: `Color: ${color}`, href: filterHref({ color: "all" }) });

  return (
    <div>
      <nav aria-label="Filter by fabric" className="flex flex-wrap gap-2">
        {CATEGORIES.map((item) => {
          const active = item === category;
          return (
            <Link
              key={item}
              href={filterHref({ category: item })}
              scroll={false}
              aria-current={active ? "true" : undefined}
              className={`inline-flex min-h-11 items-center rounded-full border px-4 py-2 text-xs sm:text-sm font-medium tracking-wide transition-colors ${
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

      <div className="mt-6 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex flex-wrap items-end gap-5">
          {showSizeFilter && sizeOptions.length > 0 && (
            <div>
              <p className="mb-2 text-xs font-medium tracking-[0.18em] uppercase text-charcoal/50">
                Size availability
              </p>
              <div
                role="group"
                aria-label="Filter by size"
                className="flex gap-2 overflow-x-auto pb-1"
              >
                {[{ value: "all", label: "All Sizes" }, ...sizeOptions].map((option) => {
                  const active = size === option.value;
                  return (
                    <Link
                      key={option.value}
                      href={filterHref({ size: option.value })}
                      scroll={false}
                      aria-current={active ? "true" : undefined}
                      className={`inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-md border px-4 py-2 text-sm font-medium transition-colors ${
                        active
                          ? "bg-bottle text-kora border-bottle"
                          : "border-brass/40 text-charcoal/75 hover:border-bottle hover:text-bottle"
                      }`}
                    >
                      {option.label}
                    </Link>
                  );
                })}
              </div>
            </div>
          )}

          {colorOptions.length > 1 && (
            <div>
              <p className="mb-2 text-xs font-medium tracking-[0.18em] uppercase text-charcoal/50">
                Color
              </p>
              <div
                role="group"
                aria-label="Filter by color"
                className="flex gap-2 overflow-x-auto pb-1"
              >
                <Link
                  href={filterHref({ color: "all" })}
                  scroll={false}
                  aria-current={color === "all" ? "true" : undefined}
                  className={`inline-flex min-h-11 shrink-0 items-center rounded-md border px-4 py-2 text-sm font-medium transition-colors ${
                    color === "all"
                      ? "bg-bottle text-kora border-bottle"
                      : "border-brass/40 text-charcoal/75 hover:border-bottle hover:text-bottle"
                  }`}
                >
                  All
                </Link>
                {colorOptions.map((option) => {
                  const active = color === option.name;
                  return (
                    <Link
                      key={option.name}
                      href={filterHref({ color: option.name })}
                      scroll={false}
                      aria-current={active ? "true" : undefined}
                      aria-label={`Filter by ${option.name}`}
                      title={option.name}
                      className={`relative flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-md border transition-all ${
                        active
                          ? "border-bottle ring-2 ring-bottle ring-offset-2 ring-offset-kora"
                          : "border-brass/40 hover:border-bottle"
                      }`}
                    >
                      <span
                        className="h-5 w-5 rounded-full border border-charcoal/15"
                        style={{ backgroundColor: option.hex }}
                        aria-hidden="true"
                      />
                    </Link>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <label className="flex items-center gap-2 text-sm text-charcoal/70">
            <span className="flex items-center gap-1.5 whitespace-nowrap">
              <ArrowUpDown className="h-4 w-4" aria-hidden="true" />
              Sort
            </span>
            <select
              value={sort}
              onChange={(event) => {
                router.push(filterHref({ sort: event.target.value as SortKey }), {
                  scroll: false,
                });
              }}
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

      {/* Active filter chips */}
      {activeChips.length > 0 && (
        <div
          className="mt-5 flex flex-wrap items-center gap-2"
          role="group"
          aria-label="Active filters"
        >
          {activeChips.map((chip) => (
            <Link key={chip.label} href={chip.href} scroll={false} className={chipCls}>
              {chip.label}
              <X className="h-3 w-3" aria-hidden="true" />
              <span className="sr-only">(remove filter)</span>
            </Link>
          ))}
          <Link
            href={basePath}
            scroll={false}
            className="inline-flex min-h-9 items-center rounded-full px-3.5 text-xs font-semibold text-charcoal/60 underline underline-offset-2 transition-colors hover:text-bottle"
          >
            Clear all
          </Link>
        </div>
      )}

      <p className="mt-6 text-xs text-charcoal/50" aria-live="polite">
        {filteredProducts.length}{" "}
        {filteredProducts.length === 1 ? "piece" : "pieces"}
        {category !== "All" ? ` in ${category}` : ""}
        {showSizeFilter && size !== "all"
          ? ` · size ${sizeOptions.find((o) => o.value === size)?.label ?? size}`
          : ""}
        {color !== "all" ? ` · ${color}` : ""}
      </p>

      {filteredProducts.length === 0 ? (
        <div className="mt-8 rounded-lg border border-brass/30 bg-sand/50 px-6 py-14 text-center">
          <p className="font-serif text-2xl text-charcoal">
            No pieces match your filters
          </p>
          <p className="mt-2 text-sm text-charcoal/60">
            Try another size or reset the collection to see everything again.
          </p>
          <Link
            href={basePath}
            className="mt-6 inline-flex min-h-11 items-center rounded-md bg-bottle px-6 py-3 text-sm font-medium tracking-wide text-kora transition-colors hover:bg-bottle/90"
          >
            Reset Filters
          </Link>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
            <span className="text-xs text-charcoal/50">Quick jumps:</span>
            {QUICK_CATEGORY_PILLS.map((item) => (
              <Link
                key={item}
                href={filterHref({ category: item, size: "all", color: "all" })}
                scroll={false}
                className="inline-flex min-h-9 items-center rounded-full border border-brass/40 px-3.5 py-1.5 text-xs font-medium text-charcoal/75 transition-colors hover:border-bottle hover:text-bottle"
              >
                {item}
              </Link>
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
