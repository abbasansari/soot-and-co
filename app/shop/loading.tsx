import ProductCardSkeleton from "@/components/ProductCardSkeleton";

const SKELETON_COUNT = 8;

export default function ShopLoading() {
  return (
    <main className="flex-1 w-full max-w-6xl mx-auto px-6 py-12 sm:py-16">
      <div className="mb-10 animate-pulse text-center">
        <div className="mx-auto h-3 w-44 rounded bg-brass/20" />
        <div className="mx-auto mt-3 h-10 w-64 max-w-full rounded bg-brass/25" />
        <div className="mx-auto mt-4 h-4 w-96 max-w-full rounded bg-brass/15" />
      </div>

      <div className="flex flex-wrap justify-center gap-2" aria-hidden="true">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="h-9 w-32 rounded-full bg-brass/15" />
        ))}
      </div>

      <div
        className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
        aria-hidden="true"
      >
        <div className="h-10 w-56 rounded-md bg-brass/15" />
        <div className="h-10 w-40 rounded-md bg-brass/15" />
      </div>

      <ul className="mt-10 grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-x-4 sm:gap-x-6 gap-y-10">
        {Array.from({ length: SKELETON_COUNT }).map((_, i) => (
          <li key={i}>
            <ProductCardSkeleton />
          </li>
        ))}
      </ul>
    </main>
  );
}
