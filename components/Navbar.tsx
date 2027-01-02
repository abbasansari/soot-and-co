"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, PackageSearch, Search, ShoppingBag, X } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useToast } from "@/components/Toaster";
import { useFocusTrap, useScrollLock } from "@/lib/a11y";
import { mockProducts, formatPKR } from "@/lib/mockProducts";
import { BRAND } from "@/lib/constants";

const NAV_LINKS = [
  { label: "Shop", href: "/shop" },
  { label: "Unstitched", href: "/unstitched" },
  { label: "Stitched", href: "/stitched" },
  { label: "Fabric Guide", href: "/fabric-guide" },
];

/** Shortcuts offered when a query finds nothing — keeps shoppers moving. */
const EMPTY_SEARCH_LINKS = [
  { label: "Unstitched 4.5m cuts", href: "/unstitched" },
  { label: "Stitched S–XL", href: "/stitched" },
  { label: "Best sellers", href: "/shop?sort=featured" },
];

interface SearchResult {
  slug: string;
  name: string;
  urduName?: string;
  category: string;
  price: number;
}

const CATEGORY_LABELS: Record<string, string> = {
  "egyptian-cotton": "Egyptian Cotton",
  "wash-and-wear": "Summer Wash & Wear",
  "lawn-malmal": "Pure Lawn / Malmal",
  "festive-eid": "Festive & Eid",
};

const FALLBACK_RESULTS: SearchResult[] = mockProducts.map((p) => ({
  slug: p.slug,
  name: p.name,
  urduName: p.urduName,
  category: p.category,
  price: p.price,
}));

export default function Navbar() {
  const { itemCount, toggleCart } = useCart();
  const { toast } = useToast();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [catalog, setCatalog] = useState<SearchResult[] | null>(null);
  const [searchOffline, setSearchOffline] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchToggleRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLElement>(null);

  useScrollLock(menuOpen);
  useFocusTrap(menuOpen, menuRef, () => setMenuOpen(false));

  // Close the mobile menu on navigation.
  useEffect(() => setMenuOpen(false), [pathname]);

  // Close the search popover on outside click or Escape, returning focus.
  useEffect(() => {
    if (!searchOpen) return;
    function onClickOutside(e: MouseEvent) {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
        setQuery("");
      }
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setSearchOpen(false);
        setQuery("");
        searchToggleRef.current?.focus();
      }
    }
    document.addEventListener("mousedown", onClickOutside);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClickOutside);
      document.removeEventListener("keydown", onKey);
    };
  }, [searchOpen]);

  const loadCatalog = useCallback(async () => {
    if (catalog) return;
    try {
      const res = await fetch("/api/products");
      const json = (await res.json()) as {
        success?: boolean;
        data?: {
          products?: {
            slug: string;
            name: string;
            urduTagline?: string;
            category: string;
            pricePkr: number;
          }[];
        };
      };
      if (!res.ok || !json.success || !json.data?.products) throw new Error("search fetch failed");
      setCatalog(
        json.data.products.map((p) => ({
          slug: p.slug,
          name: p.name,
          urduName: p.urduTagline,
          category: CATEGORY_LABELS[p.category] ?? p.category,
          price: p.pricePkr,
        }))
      );
      setSearchOffline(false);
    } catch {
      // Slow/offline network: fall back to the bundled catalog instead of
      // leaving search dead.
      setCatalog(FALLBACK_RESULTS);
      setSearchOffline(true);
      toast("Search is offline — showing the saved catalog.", { kind: "error" });
    }
  }, [catalog, toast]);

  function toggleSearch() {
    setSearchOpen((v) => {
      if (!v) void loadCatalog();
      return !v;
    });
    if (searchOpen) {
      setQuery("");
      searchToggleRef.current?.focus();
    }
  }

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return (catalog ?? FALLBACK_RESULTS)
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          (p.urduName ?? "").includes(query.trim())
      )
      .slice(0, 6);
  }, [query, catalog]);

  return (
    <>
      {/* Announcement bar */}
      <div className="bg-bottle text-kora">
        <p className="mx-auto max-w-6xl px-4 py-2 text-center text-[11px] sm:text-xs font-medium tracking-[0.14em] uppercase">
          Free Delivery across Pakistan on orders above PKR 5,000{" "}
          <span className="hidden sm:inline text-kora/60">|</span>{" "}
          <span className="sm:hidden">· </span>Prepay &amp; Get 5% Off
        </p>
      </div>

      {/* Sticky header */}
      <header className="sticky top-0 z-40 bg-kora/90 backdrop-blur-md border-b border-brass/30">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="relative flex h-16 items-center justify-between">
            {/* Left: hamburger (mobile) + links (desktop) */}
            <div className="flex items-center gap-6 flex-1 justify-start">
              <button
                onClick={() => setMenuOpen(true)}
                aria-label="Open menu"
                className="lg:hidden flex h-11 w-11 -ml-2 items-center justify-center text-charcoal hover:text-bottle transition-colors touch-manipulation"
              >
                <Menu className="h-5 w-5" />
              </button>
              <nav aria-label="Primary" className="hidden lg:flex items-center gap-8">
                {NAV_LINKS.map((link) => {
                  const active =
                    pathname === link.href || pathname.startsWith(`${link.href}/`);
                  return (
                    <Link
                      key={link.href}
                      href={link.href}
                      aria-current={active ? "page" : undefined}
                      className={`text-sm font-medium tracking-wide transition-colors touch-manipulation ${
                        active ? "text-bottle" : "text-charcoal/80 hover:text-bottle"
                      }`}
                    >
                      {link.label}
                    </Link>
                  );
                })}
              </nav>
            </div>

            {/* Center: wordmark */}
            <Link
              href="/"
              className="absolute left-1/2 -translate-x-1/2 font-serif text-2xl sm:text-[1.7rem] tracking-[0.14em] text-charcoal hover:text-bottle transition-colors touch-manipulation"
              aria-label={`${BRAND.name} home`}
            >
              SOOT <span className="text-brass">&amp;</span> CO.
            </Link>

            {/* Right: search + cart */}
            <div className="flex items-center gap-1 sm:gap-2 flex-1 justify-end">
              <div className="relative" ref={searchRef}>
                <button
                  ref={searchToggleRef}
                  onClick={toggleSearch}
                  aria-label="Search products"
                  aria-expanded={searchOpen}
                  className="flex h-11 w-11 items-center justify-center text-charcoal hover:text-bottle transition-colors touch-manipulation"
                >
                  {searchOpen ? <X className="h-5 w-5" /> : <Search className="h-5 w-5" />}
                </button>
                {searchOpen && (
                  <div className="absolute right-0 top-full mt-2 w-72 sm:w-96 bg-kora border border-brass/40 rounded-lg shadow-xl p-3">
                    <input
                      ref={searchInputRef}
                      autoFocus
                      type="search"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Search suits, fabrics, colors…"
                      className="w-full bg-sand/60 border border-brass/40 rounded-md px-3 py-2.5 text-sm text-charcoal placeholder:text-charcoal/40 focus:outline-none focus:ring-1 focus:ring-bottle"
                      aria-label="Search products"
                    />
                    {query.trim() && (
                      <div className="mt-2">
                        {results.length === 0 ? (
                          <div className="px-3 py-3">
                            <p className="text-sm text-charcoal/55">
                              Nothing found for &quot;{query.trim()}&quot; — try a fabric
                              like &quot;cotton&quot; or &quot;lawn&quot;, or jump straight
                              to a collection:
                            </p>
                            <ul className="mt-3 space-y-1">
                              {EMPTY_SEARCH_LINKS.map((link) => (
                                <li key={link.href}>
                                  <Link
                                    href={link.href}
                                    onClick={() => setSearchOpen(false)}
                                    className="flex min-h-11 items-center rounded-md px-3 text-sm font-medium text-bottle hover:bg-sand/70 transition-colors touch-manipulation"
                                  >
                                    {link.label}
                                  </Link>
                                </li>
                              ))}
                            </ul>
                          </div>
                        ) : (
                          <ul className="max-h-64 overflow-y-auto">
                            {results.map((p) => (
                              <li key={p.slug}>
                                <Link
                                  href={`/product/${p.slug}`}
                                  onClick={() => setSearchOpen(false)}
                                  className="flex min-h-11 items-center justify-between px-3 py-2 rounded-md hover:bg-sand/70 transition-colors touch-manipulation"
                                >
                                  <span className="text-sm text-charcoal truncate">{p.name}</span>
                                  <span className="text-xs text-bottle font-medium tabular-nums ml-3 shrink-0">
                                    {formatPKR(p.price)}
                                  </span>
                                </Link>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    )}
                    {searchOffline && (
                      <p className="mt-2 border-t border-brass/25 px-3 pt-2 text-[11px] text-charcoal/50">
                        Offline — results from the saved catalog may be out of date.
                      </p>
                    )}
                  </div>
                )}
              </div>

              <Link
                href="/track"
                aria-label="Track your order"
                aria-current={pathname === "/track" ? "page" : undefined}
                className="hidden md:flex h-11 w-11 items-center justify-center text-charcoal hover:text-bottle transition-colors touch-manipulation"
              >
                <PackageSearch className="h-5 w-5" />
              </Link>

              <button
                onClick={toggleCart}
                aria-label={`Open cart, ${itemCount} items`}
                className="relative flex h-11 w-11 items-center justify-center text-charcoal hover:text-bottle transition-colors touch-manipulation"
              >
                <ShoppingBag className="h-5 w-5" />
                {itemCount > 0 && (
                  <span className="absolute top-0.5 right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-brass px-1 text-[10px] font-bold tabular-nums text-charcoal">
                    {itemCount > 99 ? "99+" : itemCount}
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile drawer */}
      <div
        className={`fixed inset-0 z-50 lg:hidden ${menuOpen ? "" : "pointer-events-none"}`}
        aria-hidden={!menuOpen}
      >
        <div
          onClick={() => setMenuOpen(false)}
          className={`absolute inset-0 bg-charcoal/40 backdrop-blur-sm transition-opacity duration-300 ${
            menuOpen ? "opacity-100" : "opacity-0"
          }`}
        />
        <aside
          ref={menuRef}
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
          inert={!menuOpen}
          className={`absolute left-0 top-0 h-full w-72 bg-kora shadow-2xl flex flex-col transform transition-transform duration-300 ease-out ${
            menuOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div className="flex items-center justify-between px-6 py-4 border-b border-brass/30">
            <span className="font-serif text-xl tracking-[0.14em] text-charcoal">
              SOOT <span className="text-brass">&amp;</span> CO.
            </span>
            <button
              onClick={() => setMenuOpen(false)}
              aria-label="Close menu"
              className="flex h-11 w-11 items-center justify-center text-charcoal/60 hover:text-charcoal touch-manipulation"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <nav aria-label="Mobile" className="flex-1 px-6 py-6">
            <ul className="space-y-1">
              {NAV_LINKS.map((link) => {
                const active =
                  pathname === link.href || pathname.startsWith(`${link.href}/`);
                return (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      onClick={() => setMenuOpen(false)}
                      aria-current={active ? "page" : undefined}
                      className={`block py-3 font-serif text-2xl transition-colors touch-manipulation border-b border-brass/15 ${
                        active ? "text-bottle" : "text-charcoal hover:text-bottle"
                      }`}
                    >
                      {link.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
          <div className="border-t border-brass/25 px-6 py-4">
            <ul className="space-y-1">
              <li>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    toggleSearch();
                  }}
                  className="flex min-h-11 w-full items-center gap-3 text-sm font-medium text-charcoal/80 hover:text-bottle transition-colors touch-manipulation"
                >
                  <Search className="h-4 w-4" aria-hidden="true" />
                  Search
                </button>
              </li>
              <li>
                <Link
                  href="/track"
                  onClick={() => setMenuOpen(false)}
                  className="flex min-h-11 items-center gap-3 text-sm font-medium text-charcoal/80 hover:text-bottle transition-colors touch-manipulation"
                >
                  <PackageSearch className="h-4 w-4" aria-hidden="true" />
                  Track Order
                </Link>
              </li>
            </ul>
            <p className="mt-4 text-xs text-charcoal/50">{BRAND.location}</p>
          </div>
        </aside>
      </div>
    </>
  );
}
