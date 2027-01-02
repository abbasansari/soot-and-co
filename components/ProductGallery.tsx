"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import type { Product } from "@/lib/types";

interface Props {
  product: Product;
  activeVariant: number;
  onSelect: (index: number) => void;
}

const SWIPE_THRESHOLD_PX = 40;

export default function ProductGallery({ product, activeVariant, onSelect }: Props) {
  const [imageIndex, setImageIndex] = useState(0);
  const [failedImages, setFailedImages] = useState<Set<string>>(new Set());
  const variant = product.variants[activeVariant] ?? product.variants[0];
  const mark = product.urduName?.trim().charAt(0) || "س";
  const touchStartX = useRef<number | null>(null);

  const images = product.images.filter((image) => !failedImages.has(image));
  const clampedIndex = Math.min(imageIndex, Math.max(0, images.length - 1));
  const activeImage = images[clampedIndex];
  const hasImages = images.length > 0;

  // When the shopper picks a color, jump the gallery to that color's own
  // photography when the catalog carries per-variant images.
  const variantImage = variant?.images?.find((image) => images.includes(image));
  useEffect(() => {
    if (!variantImage) return;
    const idx = images.indexOf(variantImage);
    if (idx >= 0) setImageIndex(idx);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [variantImage]);

  function markFailed(image: string) {
    setFailedImages((current) => new Set(current).add(image));
  }

  function goTo(index: number) {
    if (images.length === 0) return;
    setImageIndex(((index % images.length) + images.length) % images.length);
  }

  function onTouchStart(e: React.TouchEvent) {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  }

  function onTouchEnd(e: React.TouchEvent) {
    if (touchStartX.current === null || images.length < 2) return;
    const delta = (e.changedTouches[0]?.clientX ?? 0) - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(delta) < SWIPE_THRESHOLD_PX) return;
    goTo(clampedIndex + (delta < 0 ? 1 : -1));
  }

  return (
    <div>
      {/* Main viewer — product photography when available, fabric swatch otherwise */}
      <div
        className="relative aspect-[3/4] overflow-hidden rounded-lg border border-brass/30 bg-sand touch-pan-y"
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
        {activeImage ? (
          <Image
            key={activeImage}
            src={activeImage}
            alt={`${product.name} — ${variant?.colorName ?? product.category}`}
            fill
            priority
            sizes="(min-width: 1024px) 50vw, 100vw"
            className="object-cover"
            onError={() => markFailed(activeImage)}
            draggable={false}
          />
        ) : (
          <>
            <div
              className="absolute inset-0 fabric-grain transition-colors duration-300"
              style={{
                background: `linear-gradient(160deg, ${variant?.hex ?? "#B89B72"}66 0%, #F1ECE3 55%, #E7DDCB 100%)`,
              }}
              aria-hidden="true"
            />
            <div
              className="absolute inset-0 flex items-center justify-center font-urdu text-[9rem] sm:text-[11rem] leading-none text-charcoal/10 select-none"
              aria-hidden="true"
            >
              {mark}
            </div>
          </>
        )}
        {product.badge && (
          <span className="absolute left-3 top-3 rounded-full bg-brass/90 text-charcoal px-3 py-1 text-[10px] font-semibold tracking-[0.15em] uppercase">
            {product.badge}
          </span>
        )}
        {variant && (
          <span className="absolute bottom-3 right-3 rounded-full bg-kora/80 backdrop-blur px-3 py-1 text-[11px] text-charcoal/70 border border-brass/30">
            {variant.colorName}
          </span>
        )}
      </div>

      {/* Position dots — sync with swipe and thumbnails */}
      {images.length > 1 && (
        <div className="mt-3 flex items-center justify-center gap-2" role="group" aria-label="Image position">
          {images.map((image, index) => (
            <button
              key={image}
              aria-current={index === clampedIndex ? "true" : undefined}
              aria-label={`Go to image ${index + 1} of ${images.length}`}
              onClick={() => goTo(index)}
              className={`h-2 w-2 rounded-full transition-[transform,background-color] touch-manipulation ${
                index === clampedIndex ? "bg-bottle scale-125" : "bg-brass/40 hover:bg-brass"
              }`}
            />
          ))}
        </div>
      )}

      {/* Product image strip */}
      {hasImages && images.length > 1 && (
        <div
          className="mt-3 flex gap-3 overflow-x-auto snap-x snap-mandatory pb-1"
          role="radiogroup"
          aria-label={`${product.name} images`}
        >
          {images.map((image, index) => (
            <button
              key={image}
              type="button"
              role="radio"
              aria-checked={index === clampedIndex}
              aria-label={`View image ${index + 1} of ${product.name}`}
              onClick={() => goTo(index)}
              className={`relative h-16 w-16 sm:h-20 sm:w-20 shrink-0 snap-start rounded-md border overflow-hidden transition-[box-shadow,opacity] touch-manipulation ${
                index === clampedIndex
                  ? "ring-2 ring-bottle ring-offset-2 ring-offset-kora"
                  : "border-brass/30 opacity-70 hover:opacity-100"
              }`}
            >
              <Image src={image} alt="" fill sizes="80px" className="object-cover" />
            </button>
          ))}
        </div>
      )}

      {/* Color swatch strip */}
      {product.variants.length > 1 && (
        <>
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
                className={`relative h-16 w-16 sm:h-20 sm:w-20 shrink-0 snap-start rounded-md border overflow-hidden transition-[box-shadow,opacity] touch-manipulation ${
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
        </>
      )}
    </div>
  );
}
