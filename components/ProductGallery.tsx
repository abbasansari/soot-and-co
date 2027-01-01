"use client";

import type { Product } from "@/lib/types";

interface Props {
  product: Product;
  activeVariant: number;
  onSelect: (index: number) => void;
}

export default function ProductGallery({ product, activeVariant, onSelect }: Props) {
  const variant = product.variants[activeVariant] ?? product.variants[0];
  const mark = product.urduName?.trim().charAt(0) || "س";

  return (
    <div>
      {/* Main viewer — 4:5 placeholder fabric surface tinted by active color */}
      <div className="relative aspect-[4/5] overflow-hidden rounded-lg border border-brass/30 bg-sand">
        <div
          className="absolute inset-0 fabric-grain transition-colors duration-300"
          style={{
            background: `linear-gradient(160deg, ${variant.hex}66 0%, #F1ECE3 55%, #E7DDCB 100%)`,
          }}
          aria-hidden="true"
        />
        <div
          className="absolute inset-0 flex items-center justify-center font-urdu text-[9rem] sm:text-[11rem] leading-none text-charcoal/10 select-none"
          aria-hidden="true"
        >
          {mark}
        </div>
        {product.badge && (
          <span className="absolute left-3 top-3 rounded-full bg-brass/90 text-charcoal px-3 py-1 text-[10px] font-semibold tracking-[0.15em] uppercase">
            {product.badge}
          </span>
        )}
        <span className="absolute bottom-3 right-3 rounded-full bg-kora/80 backdrop-blur px-3 py-1 text-[11px] text-charcoal/70 border border-brass/30">
          {variant.colorName}
        </span>
      </div>

      {/* Thumbnail strip — swipe-friendly */}
      <div
        className="mt-3 flex gap-3 overflow-x-auto snap-x snap-mandatory pb-1"
        role="radiogroup"
        aria-label="Product color variants"
      >
        {product.variants.map((v, i) => (
          <button
            key={v.sku}
            role="radio"
            aria-checked={i === activeVariant}
            aria-label={`View ${product.name} in ${v.colorName}`}
            onClick={() => onSelect(i)}
            className={`relative h-16 w-16 sm:h-20 sm:w-20 shrink-0 snap-start rounded-md border overflow-hidden transition-all ${
              i === activeVariant
                ? "ring-2 ring-bottle ring-offset-2 ring-offset-kora"
                : "border-brass/30 opacity-70 hover:opacity-100"
            }`}
            style={{
              background: `linear-gradient(160deg, ${v.hex}88 0%, #F1ECE3 100%)`,
            }}
          >
            <span className="absolute inset-0 fabric-grain opacity-40" aria-hidden="true" />
          </button>
        ))}
      </div>
      <p className="mt-2 text-[11px] text-charcoal/50">
        {product.variants.length} colorways — tap a swatch to preview.
      </p>
    </div>
  );
}
