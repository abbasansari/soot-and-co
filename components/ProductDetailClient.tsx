"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { MessageCircle, Minus, Plus, Ruler, ShoppingBag } from "lucide-react";
import ProductGallery from "@/components/ProductGallery";
import SizeGuideModal from "@/components/SizeGuideModal";
import FabricSpecs from "@/components/FabricSpecs";
import { useCart } from "@/context/CartContext";
import {
  formatPKR,
  getFabricLabel,
  getUrduTagline,
} from "@/lib/mockProducts";
import { LINKS } from "@/lib/constants";
import {
  isUnstitchedSizeValue,
  variantSizeRows,
  type Product,
  type ProductCollection,
  type VariantSizeStock,
} from "@/lib/types";

const STOCK_LABELS = {
  "in-stock": "In Stock — Ready to Dispatch",
  "low-stock": "Low Stock — Order Soon",
  "out-of-stock": "Out of Stock",
} as const;

const COLLECTION_LABELS: Record<ProductCollection, string> = {
  unstitched: "Unstitched",
  stitched: "Stitched",
};

export default function ProductDetailClient({ product }: { product: Product }) {
  const { addItem } = useCart();
  const [variantIdx, setVariantIdx] = useState(0);
  const [collection, setCollection] = useState<ProductCollection | null>(null);
  const [sizeValue, setSizeValue] = useState<string | null>(null);
  const [qty, setQty] = useState(1);
  const [guideOpen, setGuideOpen] = useState(false);
  const [showSticky, setShowSticky] = useState(false);
  const ctaRef = useRef<HTMLDivElement>(null);

  const variant = product.variants[variantIdx] ?? product.variants[0];

  // Real sellable rows (color × size) for the selected color.
  const rows = useMemo(
    () => (variant ? variantSizeRows(product, variant) : []),
    [product, variant]
  );
  const unstitchedRows = rows.filter((row) => isUnstitchedSizeValue(row.size.value));
  const stitchedRows = rows.filter((row) => !isUnstitchedSizeValue(row.size.value));
  const hasUnstitched = unstitchedRows.length > 0;
  const hasStitched = stitchedRows.length > 0;

  // Resolve the active collection: honour the shopper's choice while it still
  // has rows, otherwise fall back to whatever this color actually sells.
  const activeCollection: ProductCollection | null =
    collection === "unstitched" && hasUnstitched
      ? "unstitched"
      : collection === "stitched" && hasStitched
        ? "stitched"
        : hasUnstitched
          ? "unstitched"
          : hasStitched
            ? "stitched"
            : null;

  const collectionRows =
    activeCollection === "unstitched"
      ? unstitchedRows
      : activeCollection === "stitched"
        ? stitchedRows
        : [];

  // Resolve the selected size inside the active collection, preferring the
  // shopper's pick, then the first in-stock row, then the first row.
  const selectedRow: VariantSizeStock | undefined =
    collectionRows.find((row) => row.size.value === sizeValue) ??
    collectionRows.find((row) => row.stock > 0) ??
    collectionRows[0];

  const outOfStock =
    !variant || !selectedRow || selectedRow.stock <= 0 || product.stockStatus === "out-of-stock";
  const maxQty = Math.max(1, Math.min(10, selectedRow?.stock ?? 1));

  // Keep qty within the selected combination's stock ceiling.
  useEffect(() => {
    setQty((q) => Math.min(q, maxQty));
  }, [maxQty]);

  // Show sticky mobile bar once the main CTA scrolls out of view
  useEffect(() => {
    const el = ctaRef.current;
    if (!el) return;
    const onScroll = () => setShowSticky(el.getBoundingClientRect().bottom < 0);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  function selectCollection(next: ProductCollection) {
    setCollection(next);
    const nextRows = next === "unstitched" ? unstitchedRows : stitchedRows;
    const preferred =
      nextRows.find((row) => row.size.value === sizeValue && row.stock > 0) ??
      nextRows.find((row) => row.stock > 0) ??
      nextRows[0];
    setSizeValue(preferred?.size.value ?? null);
  }

  function selectColor(index: number) {
    setVariantIdx(index);
    // If the new color doesn't sell the current size, fall back to its first
    // in-stock row in the same collection (handled by the derivation above).
    const nextVariant = product.variants[index];
    if (!nextVariant) return;
    const nextRows = variantSizeRows(product, nextVariant);
    const sameCollection =
      activeCollection === "unstitched"
        ? nextRows.filter((row) => isUnstitchedSizeValue(row.size.value))
        : nextRows.filter((row) => !isUnstitchedSizeValue(row.size.value));
    if (!sameCollection.some((row) => row.size.value === sizeValue)) {
      setSizeValue(null); // let the derivation pick the best available row
    }
    setQty(1);
  }

  function handleAddToCart() {
    if (outOfStock || !variant || !selectedRow) return;
    addItem({
      product,
      variant,
      size: selectedRow.size,
      quantity: qty,
      sku: selectedRow.sku,
      maxStock: selectedRow.stock,
    });
  }

  const whatsappMsg = useMemo(
    () =>
      encodeURIComponent(
        `Assalam-o-Alaikum Soot & Co., I would like to order:\n\n• ${product.name}\n• Color: ${variant?.colorName ?? "—"}\n• Size/Cut: ${selectedRow?.size.label ?? "—"}\n• Quantity: ${qty}\n\nPrice: ${formatPKR(product.price * qty)}. Please confirm availability.`
      ),
    [product, variant, selectedRow, qty]
  );

  return (
    <>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-14">
        {/* Gallery */}
        <ProductGallery product={product} activeVariant={variantIdx} onSelect={selectColor} />

        {/* Info & selectors */}
        <div className="flex flex-col">
          <p className="text-xs font-medium tracking-[0.25em] uppercase text-brass">
            {product.category}
          </p>
          <h1 className="mt-2 font-serif text-3xl sm:text-4xl text-charcoal leading-tight">
            {product.name}
          </h1>
          <p dir="rtl" lang="ur" className="mt-2 font-urdu text-xl text-bottle">
            {getUrduTagline(product)}
          </p>

          <div className="mt-4 flex items-baseline gap-3">
            <span className="font-serif text-3xl text-charcoal">{formatPKR(product.price)}</span>
            {product.compareAtPrice && product.compareAtPrice > product.price && (
              <span className="text-lg text-charcoal/40 line-through">
                {formatPKR(product.compareAtPrice)}
              </span>
            )}
            {product.weightNote && (
              <span className="text-xs text-charcoal/55">{product.weightNote}</span>
            )}
          </div>

          <p
            className={`mt-3 text-sm font-medium ${
              outOfStock
                ? "text-red-800"
                : selectedRow && selectedRow.stock <= 5
                  ? "text-brass"
                  : "text-bottle"
            }`}
            aria-live="polite"
          >
            {outOfStock
              ? STOCK_LABELS["out-of-stock"]
              : selectedRow && selectedRow.stock <= 5
                ? `Only ${selectedRow.stock} left in ${selectedRow.size.label} — order soon`
                : STOCK_LABELS[product.stockStatus ?? "in-stock"]}
          </p>

          {/* Collection selector — only when both cuts actually exist */}
          {hasUnstitched && hasStitched && (
            <div className="mt-7">
              <p className="text-sm text-charcoal/70 mb-2">
                Collection:{" "}
                <span className="font-medium text-charcoal">
                  {activeCollection ? COLLECTION_LABELS[activeCollection] : "—"}
                </span>
              </p>
              <div
                role="radiogroup"
                aria-label="Collection"
                className="inline-flex rounded-md border border-brass/40 overflow-hidden"
              >
                {(["unstitched", "stitched"] as const).map((option) => (
                  <button
                    key={option}
                    role="radio"
                    aria-checked={activeCollection === option}
                    onClick={() => selectCollection(option)}
                    className={`min-h-11 px-6 py-2.5 text-sm font-medium transition-colors touch-manipulation ${
                      activeCollection === option
                        ? "bg-bottle text-kora"
                        : "text-charcoal/75 hover:bg-sand"
                    } ${option === "stitched" ? "border-l border-brass/40" : ""}`}
                  >
                    {COLLECTION_LABELS[option]}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Color selector */}
          {variant && (
            <div className="mt-7">
              <p className="text-sm text-charcoal/70 mb-2">
                Color:{" "}
                <span className="font-medium text-charcoal">
                  {variant.colorName}
                  {variant.stock <= 0 && (
                    <span className="ml-2 text-xs font-semibold text-red-800">— Sold out</span>
                  )}
                </span>
              </p>
              <div className="flex flex-wrap gap-3" role="radiogroup" aria-label="Color">
                {product.variants.map((v, i) => {
                  const soldOut = v.stock <= 0;
                  return (
                    <button
                      key={v.sku}
                      role="radio"
                      aria-checked={i === variantIdx}
                      aria-label={`${v.colorName}${soldOut ? " — sold out" : v.stock <= 5 ? " (low stock)" : ""}`}
                      aria-disabled={soldOut}
                      title={soldOut ? `${v.colorName} — sold out` : v.colorName}
                      disabled={soldOut}
                      onClick={() => selectColor(i)}
                      className={`relative h-11 w-11 rounded-full border-2 transition-[transform,box-shadow,opacity] touch-manipulation ${
                        i === variantIdx
                          ? "ring-2 ring-bottle ring-offset-2 ring-offset-kora scale-110"
                          : "border-charcoal/15 hover:scale-105"
                      } ${soldOut ? "opacity-40 cursor-not-allowed" : ""}`}
                      style={{ backgroundColor: v.hex }}
                    >
                      {soldOut && (
                        <span
                          className="absolute left-1/2 top-1/2 h-px w-10 -translate-x-1/2 -translate-y-1/2 -rotate-45 bg-charcoal/60"
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Size / cut selector — driven by the selected color's real rows */}
          {collectionRows.length > 0 && (
            <div className="mt-7">
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm text-charcoal/70">
                  {activeCollection === "unstitched" ? "Cut Length" : "Size"}:{" "}
                  <span className="font-medium text-charcoal">
                    {selectedRow?.size.label ?? "—"}
                  </span>
                </p>
                <button
                  onClick={() => setGuideOpen(true)}
                  className="flex min-h-11 items-center gap-1.5 px-2 text-xs font-medium text-bottle hover:text-bottle/80 underline underline-offset-2 touch-manipulation"
                >
                  <Ruler className="h-3.5 w-3.5" aria-hidden="true" />
                  Size Guide
                </button>
              </div>
              <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Size">
                {collectionRows.map((row) => {
                  const soldOut = row.stock <= 0;
                  return (
                    <button
                      key={row.size.value}
                      role="radio"
                      aria-checked={selectedRow?.size.value === row.size.value}
                      aria-disabled={soldOut}
                      disabled={soldOut}
                      title={soldOut ? `${row.size.label} — sold out` : row.size.label}
                      onClick={() => setSizeValue(row.size.value)}
                      className={`min-h-11 min-w-[3.25rem] rounded-md border px-4 py-2.5 text-sm font-medium transition-colors touch-manipulation ${
                        selectedRow?.size.value === row.size.value
                          ? "bg-bottle text-kora border-bottle"
                          : soldOut
                            ? "border-charcoal/15 text-charcoal/35 line-through cursor-not-allowed"
                            : "border-brass/40 text-charcoal/75 hover:border-bottle hover:text-bottle"
                      }`}
                    >
                      {row.size.label}
                    </button>
                  );
                })}
              </div>
              <p className="mt-2 text-[11px] text-charcoal/50">
                {getFabricLabel(product)}
                {activeCollection === "unstitched"
                  ? ` — unstitched pieces arrive as a single ${selectedRow?.size.label.replace(/^Unstitched\s*/i, "") ?? "4.5m"} length.`
                  : " — stitched to our standard S–XL block; see the Size Guide."}
              </p>
            </div>
          )}

          {/* Quantity + CTAs */}
          <div ref={ctaRef} className="mt-8">
            <div className="flex items-center gap-4">
              <div className="flex items-center border border-brass/40 rounded-md">
                <button
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="flex h-11 w-11 items-center justify-center text-charcoal/60 hover:text-charcoal touch-manipulation"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="w-10 text-center font-medium tabular-nums text-charcoal">{qty}</span>
                <button
                  onClick={() => setQty((q) => Math.min(maxQty, q + 1))}
                  aria-label="Increase quantity"
                  disabled={qty >= maxQty}
                  className="flex h-11 w-11 items-center justify-center text-charcoal/60 hover:text-charcoal disabled:opacity-30 disabled:cursor-not-allowed touch-manipulation"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
              <p className="text-xs text-charcoal/55">
                Line total{" "}
                <span className="font-semibold tabular-nums text-charcoal">{formatPKR(product.price * qty)}</span>
              </p>
            </div>

            <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                onClick={handleAddToCart}
                disabled={outOfStock}
                className="flex min-h-12 items-center justify-center gap-2 bg-charcoal text-kora py-4 rounded-md font-medium tracking-wide hover:bg-charcoal/90 transition-colors touch-manipulation disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                {outOfStock ? "Out of Stock" : "Add to Bag"}
              </button>
              <a
                href={`${LINKS.whatsapp.split("?")[0]}?text=${whatsappMsg}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 border border-charcoal/25 text-charcoal py-4 rounded-md font-medium tracking-wide hover:border-bottle hover:text-bottle transition-colors touch-manipulation"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                Order on WhatsApp
              </a>
            </div>
            <p className="mt-3 text-[11px] text-charcoal/50">
              Cash on Delivery & bank transfer (5% off) · Free delivery above PKR 5,000 ·
              14-day exchange
            </p>
          </div>
        </div>
      </div>

      {/* Specs accordion */}
      <FabricSpecs
        gsm={product.gsm}
        weightNote={product.weightNote}
        weaveNote={product.weaveNote}
        cutLength={product.cutLength}
        careNotes={product.careNotes}
        hasUnstitched={product.sizes.some((s) => isUnstitchedSizeValue(s.value))}
      />

      <SizeGuideModal open={guideOpen} onClose={() => setGuideOpen(false)} />

      {/* Sticky mobile action bar */}
      <div
        className={`md:hidden fixed bottom-0 inset-x-0 z-30 bg-kora/95 backdrop-blur border-t border-brass/40 px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] transition-transform duration-300 ${
          showSticky ? "translate-y-0" : "translate-y-full"
        }`}
        aria-hidden={!showSticky}
      >
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[11px] text-charcoal/55 truncate">
              {product.name} · {variant?.colorName} · {selectedRow?.size.label}
            </p>
            <p className="font-serif text-xl tabular-nums text-charcoal leading-tight">
              {formatPKR(product.price)}
            </p>
          </div>
          <button
            onClick={handleAddToCart}
            disabled={outOfStock}
            tabIndex={showSticky ? 0 : -1}
            className="min-h-11 shrink-0 bg-charcoal text-kora px-6 py-3 rounded-md font-semibold tracking-wide hover:bg-charcoal/90 transition-colors touch-manipulation disabled:opacity-50"
          >
            {outOfStock ? "Out of Stock" : "Add to Bag"}
          </button>
        </div>
      </div>
    </>
  );
}
