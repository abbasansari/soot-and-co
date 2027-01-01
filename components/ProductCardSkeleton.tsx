/**
 * Loading placeholder mirroring ProductCard's exact geometry — the 4:5 media
 * block, swatch row, and three text lines — so grids don't shift when real
 * cards mount (CLS prevention).
 */
export default function ProductCardSkeleton() {
  return (
    <article className="flex flex-col animate-pulse" aria-hidden="true">
      {/* Media block — same aspect ratio & radius as ProductCard's Link */}
      <div className="aspect-[4/5] rounded-lg border border-brass/25 bg-sand" />

      {/* Swatch row */}
      <div className="mt-3 flex items-center gap-2">
        <div className="h-4 w-4 rounded-full bg-brass/20" />
        <div className="h-4 w-4 rounded-full bg-brass/15" />
        <div className="h-4 w-4 rounded-full bg-brass/20" />
        <div className="ml-1 h-3 w-16 rounded bg-brass/15" />
      </div>

      {/* Details */}
      <div className="mt-2">
        <div className="h-5 w-3/4 rounded bg-brass/25" />
        <div className="mt-1.5 h-3 w-1/2 rounded bg-brass/15" />
        <div className="mt-2 h-4 w-1/3 rounded bg-brass/20" />
      </div>
    </article>
  );
}
