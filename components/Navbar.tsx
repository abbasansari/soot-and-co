"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Menu, Search, ShoppingBag, X } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { mockProducts, formatPKR } from "@/lib/mockProducts";
import { BRAND } from "@/lib/constants";

const NAV_LINKS = [
  { label: "Shop", href: "/shop" },
  { label: "Unstitched", href: "/unstitched" },
  { label: "Stitched", href: "/stitched" },
  { label: "Fabric Guide", href: "/fabric-guide" },
];

export default function Navbar() {
  const { itemCount, toggleCart } = useCart();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return mockProducts
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          (p.urduName ?? "").includes(query.trim())
      )
      .slice(0, 6);
  }, [query]);

  return (
    <>
      {/* Announcement bar */}
      <div className="bg-bottle text-kora">
        <p className="mx-auto max-w-6xl px-4 py-2 text-center text-[11px] sm:text-xs font-medium tracking-[0.14em] uppercase">
          Free Delivery across Pakistan on orders above PKR 5,000{" "}
          <span className="hidden sm:inline text-kora/60">|</span>{" "}
          <span className="sm:hidden">· </span>Pay via Bank Transfer &amp; Get 5% Off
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
                className="lg:hidden p-2 -ml-2 text-charcoal hover:text-bottle transition-colors"
              >
                <Menu className="h-5 w-5" />
              </button>
              <nav aria-label="Primary" className="hidden lg:flex items-center gap-8">
                {NAV_LINKS.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    className="text-sm font-medium tracking-wide text-charcoal/80 hover:text-bottle transition-colors"
                  >
                    {link.label}
                  </Link>
                ))}
              </nav>
            </div>

            {/* Center: wordmark */}
            <Link
              href="/"
              className="absolute left-1/2 -translate-x-1/2 font-serif text-2xl sm:text-[1.7rem] tracking-[0.14em] text-charcoal hover:text-bottle transition-colors"
              aria-label={`${BRAND.name} home`}
            >
              SOOT <span className="text-brass">&amp;</span> CO.
            </Link>

            {/* Right: search + cart */}
            <div className="flex items-center gap-1 sm:gap-2 flex-1 justify-end">
              <div className="relative" ref={searchRef}>
                <button
                  onClick={() => setSearchOpen((v) => !v)}
                  aria-label="Search products"
                  aria-expanded={searchOpen}
                  className="p-2 text-charcoal hover:text-bottle transition-colors"
                >
                  {searchOpen ? <X className="h-5 w-5" /> : <Search className="h-5 w-5" />}
                </button>
                {searchOpen && (
                  <div className="absolute right-0 top-full mt-2 w-72 sm:w-96 bg-kora border border-brass/40 rounded-lg shadow-xl p-3">
                    <input
                      autoFocus
                      type="search"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Search suits, fabrics, colors…"
                      className="w-full bg-sand/60 border border-brass/40 rounded-md px-3 py-2 text-sm text-charcoal placeholder:text-charcoal/40 focus:outline-none focus:ring-1 focus:ring-bottle"
                      aria-label="Search products"
                    />
                    {query.trim() && (
                      <ul className="mt-2 max-h-64 overflow-y-auto">
                        {results.length === 0 ? (
                          <li className="px-3 py-2 text-sm text-charcoal/50">
                            No matches — try &quot;cotton&quot; or &quot;lawn&quot;.
                          </li>
                        ) : (
                          results.map((p) => (
                            <li key={p.id}>
                              <Link
                                href={`/product/${p.slug}`}
                                onClick={() => setSearchOpen(false)}
                                className="flex items-center justify-between px-3 py-2 rounded-md hover:bg-sand/70 transition-colors"
                              >
                                <span className="text-sm text-charcoal truncate">{p.name}</span>
                                <span className="text-xs text-bottle font-medium ml-3 shrink-0">
                                  {formatPKR(p.price)}
                                </span>
                              </Link>
                            </li>
                          ))
                        )}
                      </ul>
                    )}
                  </div>
                )}
              </div>

              <button
                onClick={toggleCart}
                aria-label={`Open cart, ${itemCount} items`}
                className="relative p-2 text-charcoal hover:text-bottle transition-colors"
              >
                <ShoppingBag className="h-5 w-5" />
                {itemCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-brass px-1 text-[10px] font-bold text-charcoal">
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
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
          className={`absolute left-0 top-0 h-full w-72 bg-kora shadow-2xl flex flex-col transform transition-transform duration-300 ease-out ${
            menuOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div className="flex items-center justify-between px-6 py-5 border-b border-brass/30">
            <span className="font-serif text-xl tracking-[0.14em] text-charcoal">
              SOOT <span className="text-brass">&amp;</span> CO.
            </span>
            <button
              onClick={() => setMenuOpen(false)}
              aria-label="Close menu"
              className="p-2 text-charcoal/60 hover:text-charcoal"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <nav aria-label="Mobile" className="flex-1 px-6 py-6">
            <ul className="space-y-1">
              {NAV_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    onClick={() => setMenuOpen(false)}
                    className="block py-3 font-serif text-2xl text-charcoal hover:text-bottle transition-colors border-b border-brass/15"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="px-6 pb-8 text-xs text-charcoal/50">
            {BRAND.location}
          </div>
        </aside>
      </div>
    </>
  );
}
