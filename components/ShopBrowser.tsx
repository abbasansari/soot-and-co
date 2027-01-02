"use client";

import { useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";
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

const chipCls =
  "inline-flex min-h-9 items-center gap-1.5 rounded-full border border-bottle/40 bg-bottle/5 px-3.5 text-xs font-medium text-bottle transition-colors hover:bg-bottle/10";

function isUnstitchedSize(value: string): boolean {
  return value.toLowerCase().startsWith("unstitched");
}

function isUnstitched(product: Product): boolean {
  return product.sizes.some((size) => isUnstitchedSize(size.value));
}

function isStitched(product: Product): boolean {
  return product.sizes.some((size) => !isUnstitchedSize(size.value));
}

interface ShopBrowserProps {
  products: Product[];
  category: ProductCategory | "All";
  cut: CutFilter;
  size: string;
  color: string;
  sort: SortKey;
}

export default function ShopBrowser({
  products,
  category,
  cut,
  size,
  color,
  sort,
}: ShopBrowserProps) {
  const router = useRouter();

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
    if (cut === "unstitched") list = list.filter(isUnstitched);
    if (cut === "stitched") list = list.filter(isStitched);
    if (size !== "all") {
      list = list.filter((product) => product.sizes.some((option) => option.value === size));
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
  }, [category, cut, size, color, products, sort]);

  function filterHref(overrides: {
    category?: ProductCategory | "All";
    cut?: CutFilter;
    size?: string;
    color?: string;
    sort?: SortKey;
  }) {
    const next = {
      category: overrides.category ?? category,
      cut: overrides.cut ?? cut,
      size: overrides.size ?? size,
      color: overrides.color ?? color,
      sort: overrides.sort ?? sort,
    };
    const params = new URLSearchParams();
    if (next.category !== "All") params.set("category", next.category);
    if (next.cut !== "all") params.set("cut", next.cut);
    if (next.size !== "all") params.set("size", next.size);
    if (next.color !== "all") params.set("color", next.color);
    if (next.sort !== "featured") params.set("sort", next.sort);
    const query = params.toString();
    return query ? `/shop?${query}` : "/shop";
  }

  const activeChips: { label: string; href: string }[] = [];
  if (category !== "All")
    activeChips.push({ label: `Fabric: ${category}`, href: filterHref({ category: "All" }) });
  if (cut !== "all")
    activeChips.push({
      label: `Cut: ${cut === "unstitched" ? "Unstitched" : "Stitched"}`,
      href: filterHref({ cut: "all" }),
    });
  if (size !== "all")
    activeChips.push({
      label: `Size: ${sizeOptions.find((o) => o.value === size)?.label ?? size}`,
      href: filterHref({ size: "all" }),
    });
  if (color !== "all")
    activeChips.push({ label: `Color: ${color}`, href: filterHref({ color: "all" }) });

  return (
    <div>
      {/* Category pills */}
      <nav aria-label="Filter by category" className="flex flex-wrap justify-center gap-2">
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

      {/* Filter & sort bar */}
      <div className="mt-8 flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex flex-wrap items-center gap-4">
            <div
              role="group"
              aria-label="Filter by cut"
              className="inline-flex rounded-md border border-brass/40 overflow-hidden self-start"
            >
              {CUT_OPTIONS.map((option) => (
                <Link
                  key={option.value}
                  href={filterHref({ cut: option.value })}
                  scroll={false}
                  aria-current={cut === option.value ? "true" : undefined}
                  className={`inline-flex min-h-11 items-center px-4 py-2 text-xs sm:text-sm font-medium transition-colors ${
                    cut === option.value
                      ? "bg-bottle text-kora"
                      : "bg-transparent text-charcoal/70 hover:bg-sand"
                  } ${option.value !== "all" ? "border-l border-brass/40" : ""}`}
                >
                  {option.label}
                </Link>
              ))}
            </div>

            {sizeOptions.length > 1 && (
              <label className="flex items-center gap-2 text-sm text-charcoal/70">
                <span className="whitespace-nowrap">Size</span>
                <select
                  value={size}
                  onChange={(event) => {
                    router.push(filterHref({ size: event.target.value }), { scroll: false });
                  }}
                  className="min-h-11 rounded-md border border-brass/40 bg-kora px-3 py-2 text-sm text-charcoal focus:outline-none focus:ring-1 focus:ring-bottle"
                >
                  <option value="all">All sizes</option>
                  {sizeOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
            )}

            {colorOptions.length > 1 && (
              <label className="flex items-center gap-2 text-sm text-charcoal/70">
                <span className="whitespace-nowrap">Color</span>
                <select
                  value={color}
                  onChange={(event) => {
                    router.push(filterHref({ color: event.target.value }), { scroll: false });
                  }}
                  className="min-h-11 rounded-md border border-brass/40 bg-kora px-3 py-2 text-sm text-charcoal focus:outline-none focus:ring-1 focus:ring-bottle"
                >
                  <option value="all">All colors</option>
                  {colorOptions.map((option) => (
                    <option key={option.name} value={option.name}>
                      {option.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>

          <label className="flex items-center gap-2 text-sm text-charcoal/70 self-start sm:self-auto">
            <span className="whitespace-nowrap">Sort</span>
            <select
              value={sort}
              onChange={(event) => {
                const nextSort = event.target.value as SortKey;
                router.push(filterHref({ sort: nextSort }), { scroll: false });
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
        </div>

        {/* Active filter chips */}
        {activeChips.length > 0 && (
          <div
            className="flex flex-wrap items-center gap-2"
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
              href="/shop"
              scroll={false}
              className="inline-flex min-h-9 items-center rounded-full px-3.5 text-xs font-semibold text-charcoal/60 underline underline-offset-2 transition-colors hover:text-bottle"
            >
              Clear all
            </Link>
          </div>
        )}
      </div>

      <p className="mt-6 text-xs text-charcoal/50" aria-live="polite">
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
            className="mt-6 inline-flex min-h-11 items-center rounded-md bg-bottle text-kora px-6 py-3 text-sm font-medium tracking-wide hover:bg-bottle/90 transition-colors"
          >
            Reset Filters
          </Link>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
            <span className="text-xs text-charcoal/50">Quick jumps:</span>
            {QUICK_CATEGORY_PILLS.map((item) => (
              <Link
                key={item}
                href={filterHref({ category: item, cut: "all", size: "all", color: "all", sort: "featured" })}
                scroll={false}
                className="inline-flex min-h-9 items-center rounded-full border border-brass/40 px-3.5 py-1.5 text-xs font-medium text-charcoal/75 transition-colors hover:border-bottle hover:text-bottle"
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
