"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { SlidersHorizontal, X } from "lucide-react";
import ShopProductGrid from "@/components/ShopProductGrid";
import { useFocusTrap, useScrollLock } from "@/lib/a11y";
import { isUnstitchedSizeValue } from "@/lib/types";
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
  "inline-flex min-h-9 items-center gap-1.5 rounded-full border border-bottle/40 bg-bottle/5 px-3.5 text-xs font-medium text-bottle transition-colors touch-manipulation hover:bg-bottle/10";

const sectionLabelCls =
  "mb-2 text-xs font-medium tracking-[0.18em] uppercase text-charcoal/50";

function isUnstitched(product: Product): boolean {
  return product.sizes.some((size) => isUnstitchedSizeValue(size.value));
}

function isStitched(product: Product): boolean {
  return product.sizes.some((size) => !isUnstitchedSizeValue(size.value));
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
  const [filtersOpen, setFiltersOpen] = useState(false);
  const filterPanelRef = useRef<HTMLElement>(null);

  useScrollLock(filtersOpen);
  useFocusTrap(filtersOpen, filterPanelRef, () => setFiltersOpen(false));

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

  const sortSelect = (
    <label className="flex items-center gap-2 text-sm text-charcoal/70 self-start sm:self-auto">
      <span className="whitespace-nowrap">Sort</span>
      <select
        value={sort}
        onChange={(event) => {
          router.push(filterHref({ sort: event.target.value as SortKey }), { scroll: false });
        }}
        className="min-h-11 rounded-md border border-brass/40 bg-kora px-3 py-2 text-sm text-charcoal focus:outline-none focus:ring-1 focus:ring-bottle touch-manipulation"
      >
        {SORT_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );

  const cutGroup = (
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
          className={`inline-flex min-h-11 items-center px-4 py-2 text-xs sm:text-sm font-medium transition-colors touch-manipulation ${
            cut === option.value
              ? "bg-bottle text-kora"
              : "bg-transparent text-charcoal/70 hover:bg-sand"
          } ${option.value !== "all" ? "border-l border-brass/40" : ""}`}
        >
          {option.label}
        </Link>
      ))}
    </div>
  );

  const sizeGroup = sizeOptions.length > 1 && (
    <div>
      <p className={sectionLabelCls}>Size</p>
      <div role="group" aria-label="Filter by size" className="flex flex-wrap gap-2">
        {[{ value: "all", label: "All" }, ...sizeOptions].map((option) => {
          const active = size === option.value;
          return (
            <Link
              key={option.value}
              href={filterHref({ size: option.value })}
              scroll={false}
              aria-current={active ? "true" : undefined}
              className={`inline-flex min-h-11 min-w-11 items-center justify-center rounded-md border px-4 py-2 text-sm font-medium transition-colors touch-manipulation ${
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
  );

  const colorGroup = colorOptions.length > 1 && (
    <div>
      <p className={sectionLabelCls}>Color</p>
      <div
        role="group"
        aria-label="Filter by color"
        className="flex gap-2 overflow-x-auto pb-1 lg:max-w-md"
      >
        <Link
          href={filterHref({ color: "all" })}
          scroll={false}
          aria-current={color === "all" ? "true" : undefined}
          className={`inline-flex min-h-11 shrink-0 items-center rounded-md border px-4 py-2 text-sm font-medium transition-colors touch-manipulation ${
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
              className={`relative flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-md border transition-[border-color,box-shadow] touch-manipulation ${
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
  );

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
              className={`inline-flex min-h-11 items-center rounded-full border px-4 py-2 text-xs sm:text-sm font-medium tracking-wide transition-colors touch-manipulation ${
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

      {/* Mobile: filter drawer trigger + sort */}
      <div className="mt-8 flex items-center justify-between gap-4 lg:hidden">
        <button
          type="button"
          onClick={() => setFiltersOpen(true)}
          aria-haspopup="dialog"
          className="inline-flex min-h-11 items-center gap-2 rounded-md border border-brass/40 px-4 py-2 text-sm font-medium text-charcoal transition-colors touch-manipulation hover:border-bottle hover:text-bottle"
        >
          <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
          Filters
          {activeChips.length > 0 && (
            <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-bottle px-1.5 text-[10px] font-bold tabular-nums text-kora">
              {activeChips.length}
            </span>
          )}
        </button>
        {sortSelect}
      </div>

      {/* Desktop filter & sort bar */}
      <div className="mt-8 hidden lg:block">
        <div className="flex items-start justify-between gap-6">
          <div className="flex flex-wrap items-start gap-6">
            <div>
              <p className={sectionLabelCls}>Cut</p>
              {cutGroup}
            </div>
            {sizeGroup}
            {colorGroup}
          </div>
          {sortSelect}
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
            href="/shop"
            scroll={false}
            className="inline-flex min-h-9 items-center rounded-full px-3.5 text-xs font-semibold text-charcoal/60 underline underline-offset-2 transition-colors touch-manipulation hover:text-bottle"
          >
            Clear all
          </Link>
        </div>
      )}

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
            className="mt-6 inline-flex min-h-11 items-center rounded-md bg-bottle text-kora px-6 py-3 text-sm font-medium tracking-wide hover:bg-bottle/90 transition-colors touch-manipulation"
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
                className="inline-flex min-h-9 items-center rounded-full border border-brass/40 px-3.5 py-1.5 text-xs font-medium text-charcoal/75 transition-colors touch-manipulation hover:border-bottle hover:text-bottle"
              >
                {item}
              </Link>
            ))}
          </div>
        </div>
      ) : (
        <ShopProductGrid products={filteredProducts} />
      )}

      <p className="mt-12 text-center text-xs text-charcoal/50">
        Looking for something specific?{" "}
        <Link href="/coming-soon" className="text-bottle underline underline-offset-2">
          Join the waitlist
        </Link>{" "}
        or chat with us on WhatsApp.
      </p>

      {/* Mobile filter drawer */}
      <div
        className={`fixed inset-0 z-50 lg:hidden ${filtersOpen ? "" : "pointer-events-none"}`}
        aria-hidden={!filtersOpen}
      >
        <div
          onClick={() => setFiltersOpen(false)}
          className={`absolute inset-0 bg-charcoal/40 backdrop-blur-sm transition-opacity duration-300 ${
            filtersOpen ? "opacity-100" : "opacity-0"
          }`}
        />
        <aside
          ref={filterPanelRef}
          role="dialog"
          aria-modal="true"
          aria-label="Filters"
          inert={!filtersOpen}
          className={`absolute right-0 top-0 h-full w-full max-w-sm bg-kora shadow-2xl flex flex-col transform transition-transform duration-300 ease-out ${
            filtersOpen ? "translate-x-0" : "translate-x-full"
          }`}
        >
          <header className="flex items-center justify-between px-6 py-4 border-b border-brass/30">
            <h2 className="font-serif text-2xl text-charcoal">Filters</h2>
            <button
              onClick={() => setFiltersOpen(false)}
              aria-label="Close filters"
              className="flex h-11 w-11 items-center justify-center text-charcoal/60 hover:text-charcoal transition-colors touch-manipulation"
            >
              <X className="h-5 w-5" />
            </button>
          </header>

          <div className="flex-1 overflow-y-auto px-6 py-5 space-y-7">
            <div>
              <p className={sectionLabelCls}>Fabric</p>
              <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by fabric">
                {CATEGORIES.map((item) => {
                  const active = item === category;
                  return (
                    <Link
                      key={item}
                      href={filterHref({ category: item })}
                      scroll={false}
                      aria-current={active ? "true" : undefined}
                      className={`inline-flex min-h-11 items-center rounded-full border px-4 py-2 text-xs font-medium tracking-wide transition-colors touch-manipulation ${
                        active
                          ? "bg-bottle text-kora border-bottle"
                          : "bg-transparent text-charcoal/75 border-brass/40 hover:border-bottle hover:text-bottle"
                      }`}
                    >
                      {item}
                    </Link>
                  );
                })}
              </div>
            </div>

            <div>
              <p className={sectionLabelCls}>Cut</p>
              {cutGroup}
            </div>

            {sizeGroup}
            {colorGroup}

            <div>
              <p className={sectionLabelCls}>Sort</p>
              <div role="group" aria-label="Sort products" className="flex flex-wrap gap-2">
                {SORT_OPTIONS.map((option) => {
                  const active = sort === option.value;
                  return (
                    <Link
                      key={option.value}
                      href={filterHref({ sort: option.value })}
                      scroll={false}
                      aria-current={active ? "true" : undefined}
                      className={`inline-flex min-h-11 items-center rounded-md border px-4 py-2 text-sm font-medium transition-colors touch-manipulation ${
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
          </div>

          <footer className="border-t border-brass/30 px-6 py-4 pb-[calc(1rem+env(safe-area-inset-bottom))] flex items-center gap-3">
            <Link
              href="/shop"
              scroll={false}
              className="inline-flex min-h-11 items-center justify-center rounded-md border border-brass/40 px-5 text-sm font-medium text-charcoal/70 transition-colors touch-manipulation hover:border-bottle hover:text-bottle"
            >
              Clear all
            </Link>
            <button
              type="button"
              onClick={() => setFiltersOpen(false)}
              className="flex-1 min-h-11 rounded-md bg-bottle px-5 text-sm font-medium text-kora transition-colors touch-manipulation hover:bg-bottle/90"
            >
              Show {filteredProducts.length} {filteredProducts.length === 1 ? "piece" : "pieces"}
            </button>
          </footer>
        </aside>
      </div>
    </div>
  );
}
