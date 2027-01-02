"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import type { Product } from "@/lib/types";
import { formatPKR, getFabricLabel } from "@/lib/mockProducts";

type BadgeKey = NonNullable<Product["badge"]> | "Sold Out" | "New";

const BADGE_STYLES: Record<BadgeKey, string> = {
  "Best Seller": "bg-brass/15 text-charcoal border-brass/40",
  "New Drop": "bg-bottle/10 text-bottle border-bottle/30",
  New: "bg-bottle/10 text-bottle border-bottle/30",
  Sale: "bg-red-800/10 text-red-800 border-red-800/30",
  Limited: "bg-charcoal/10 text-charcoal border-charcoal/30",
  "Sold Out": "bg-charcoal/85 text-kora border-charcoal",
};

const NEW_PRODUCT_DAYS = 30;

/** Catalog records carry no badge field, so derive one from what we know. */
function deriveBadge(product: Product): BadgeKey | undefined {
  if (product.badge) return product.badge;
  if (product.stockStatus === "out-of-stock") return "Sold Out";
  if (product.compareAtPrice && product.compareAtPrice > product.price) return "Sale";
  if (
    product.createdAt &&
    Date.now() - new Date(product.createdAt).getTime() < NEW_PRODUCT_DAYS * 86_400_000
  ) {
    return "New";
  }
  return undefined;
}

export default function ProductCard({ product }: { product: Product }) {
  const [activeVariant, setActiveVariant] = useState(0);
  const [failedImages, setFailedImages] = useState<Set<string>>(new Set());
  const variant = product.variants[activeVariant] ?? product.variants[0];
  const fabricLabel = getFabricLabel(product);
  const badge = deriveBadge(product);

  // Prefer the selected color's own photography, then product-level images.
  const pool = [
    ...(variant?.images ?? []),
    ...product.images,
  ].filter((image, index, all) => image && all.indexOf(image) === index && !failedImages.has(image));
  const image = pool[0];
  const hoverImage = pool.length >= 2 ? pool[1] : undefined;

  function markFailed(src: string) {
    setFailedImages((current) => new Set(current).add(src));
  }

  return (
    <article className="group flex flex-col">
      <Link
        href={`/product/${product.slug}`}
        className="group/media relative block aspect-[3/4] overflow-hidden rounded-lg border border-brass/25 bg-sand transition-[transform,border-color,box-shadow] duration-300 ease-out touch-manipulation motion-safe:group-hover:-translate-y-0.5 group-hover:border-bottle/50 group-hover:shadow-[0_14px_28px_-14px_rgba(27,59,43,0.35)] motion-safe:group-focus-within:-translate-y-0.5 group-focus-within:border-bottle/50 group-focus-within:shadow-[0_14px_28px_-14px_rgba(27,59,43,0.35)] motion-safe:group-active:scale-[0.99]"
        aria-label={product.name}
      >
        {image ? (
          <>
            <Image
              src={image}
              alt={product.name}
              fill
              sizes="(min-width: 1024px) 25vw, 50vw"
              className="object-cover transition-transform duration-500 motion-safe:group-hover:scale-[1.03] motion-safe:group-focus-within/media:scale-[1.03]"
              onError={() => markFailed(image)}
            />
            {hoverImage && (
              <Image
                src={hoverImage}
                alt=""
                fill
                sizes="(min-width: 1024px) 25vw, 50vw"
                className="object-cover opacity-0 transition-[opacity,transform] duration-500 group-hover:opacity-100 group-focus-within/media:opacity-100 motion-safe:group-hover:scale-[1.03] motion-safe:group-focus-within/media:scale-[1.03]"
                onError={() => markFailed(hoverImage)}
                aria-hidden="true"
              />
            )}
          </>
        ) : (
          <>
            {/* Placeholder "fabric" surface tinted by the active swatch */}
            <div
              className="absolute inset-0 fabric-grain transition-colors duration-300"
              style={{
                background: `linear-gradient(160deg, ${variant?.hex ?? "#B89B72"}55 0%, #F1ECE3 55%, #E7DDCB 100%)`,
              }}
              aria-hidden="true"
            />
            <div
              className="absolute inset-0 flex items-center justify-center font-serif text-5xl text-charcoal/10 select-none"
              aria-hidden="true"
            >
              س
            </div>
          </>
        )}

        {badge && (
          <span
            className={`absolute left-3 top-3 rounded-full border px-3 py-1 text-[10px] font-semibold tracking-[0.15em] uppercase ${BADGE_STYLES[badge]}`}
          >
            {badge}
          </span>
        )}

        {/* Quick-view affordance — CSS-only reveal, GPU-composited */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-3 bottom-3 flex items-center justify-center rounded-full border border-brass/30 bg-kora/95 py-2 text-[10px] font-semibold tracking-[0.2em] uppercase text-bottle opacity-0 shadow-sm transition-[opacity,transform] duration-300 ease-out motion-safe:translate-y-2 motion-safe:group-hover/media:translate-y-0 group-hover/media:opacity-100 motion-safe:group-focus-within/media:translate-y-0 group-focus-within/media:opacity-100"
        >
          Quick View
        </span>
      </Link>

      {/* Color swatches */}
      {product.variants.length > 0 && (
        <div className="mt-3 flex items-center gap-2" role="radiogroup" aria-label={`${product.name} colors`}>
          {product.variants.map((v, i) => (
            <button
              key={v.sku}
              role="radio"
              aria-checked={i === activeVariant}
              aria-label={`${product.name} in ${v.colorName}`}
              title={v.colorName}
              onClick={() => setActiveVariant(i)}
              className={`relative h-4 w-4 rounded-full border transition-[transform,box-shadow] duration-200 touch-manipulation after:absolute after:-inset-3 after:content-[''] ${
                i === activeVariant
                  ? "ring-2 ring-bottle ring-offset-2 ring-offset-kora scale-110"
                  : "border-charcoal/20 hover:scale-110"
              } motion-safe:active:scale-95`}
              style={{ backgroundColor: v.hex }}
            />
          ))}
          {variant && (
            <span className="ml-1 text-[11px] text-charcoal/55">{variant.colorName}</span>
          )}
        </div>
      )}

      {/* Details */}
      <Link href={`/product/${product.slug}`} className="mt-2 block touch-manipulation">
        <h3 className="font-serif text-lg text-charcoal leading-snug group-hover:text-bottle transition-colors">
          {product.name}
        </h3>
        <p className="mt-0.5 text-xs text-charcoal/55">{fabricLabel}</p>
        <p className="mt-1.5 flex items-baseline gap-2">
          <span className="font-semibold text-bottle tabular-nums">{formatPKR(product.price)}</span>
          {product.compareAtPrice && product.compareAtPrice > product.price && (
            <span className="text-sm text-charcoal/40 line-through tabular-nums">
              {formatPKR(product.compareAtPrice)}
            </span>
          )}
        </p>
      </Link>
    </article>
  );
}
