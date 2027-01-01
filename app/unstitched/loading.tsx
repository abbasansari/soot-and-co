import ProductCardSkeleton from "@/components/ProductCardSkeleton";

const SKELETON_COUNT = 8;

function CollectionHeaderSkeleton() {
  return (
    <div className="animate-pulse" aria-hidden="true">
      <div className="h-3 w-40 rounded bg-brass/20" />
      <div className="mt-4 h-12 w-96 max-w-full rounded bg-brass/25" />
      <div className="mt-3 h-4 w-full max-w-xl rounded bg-brass/15" />
      <div className="mt-2 h-4 w-2/3 max-w-md rounded bg-brass/15" />
    </div>
  );
}

function CategoryPillsSkeleton() {
  return (
    <div className="flex flex-wrap gap-2" aria-hidden="true">
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="h-11 w-32 rounded-full bg-brass/15" />
      ))}
    </div>
  );
}

export default function UnstitchedLoading() {
  return (
    <div className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
      <CollectionHeaderSkeleton />

      <div className="mt-8 sm:mt-10">
        <CategoryPillsSkeleton />
        <ul className="mt-6 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 md:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: SKELETON_COUNT }).map((_, i) => (
            <li key={i}>
              <ProductCardSkeleton />
            </li>
          ))}
        </ul>
      </div>

      <div
        className="mt-14 h-24 animate-pulse rounded-lg border border-brass/30 bg-sand/50"
        aria-hidden="true"
      />
    </div>
  );
}
