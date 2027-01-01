import ProductCardSkeleton from "@/components/ProductCardSkeleton";

export default function ProductLoading() {
  return (
    <main className="flex-1 w-full" aria-busy="true" aria-label="Loading product">
      {/* Breadcrumb */}
      <div className="mx-auto max-w-6xl px-6 pt-8 pb-2" aria-hidden="true">
        <div className="h-3 w-56 rounded bg-brass/15" />
      </div>

      {/* Gallery + info */}
      <section
        className="mx-auto max-w-6xl px-6 pt-6 pb-4 grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12"
        aria-hidden="true"
      >
        <div className="aspect-[4/5] animate-pulse rounded-lg border border-brass/25 bg-sand" />
        <div className="animate-pulse space-y-4">
          <div className="h-3 w-32 rounded bg-brass/20" />
          <div className="h-9 w-3/4 rounded bg-brass/25" />
          <div className="h-4 w-1/3 rounded bg-brass/20" />
          <div className="h-4 w-full rounded bg-brass/15" />
          <div className="h-4 w-5/6 rounded bg-brass/15" />
          <div className="h-12 w-40 rounded-md bg-brass/20" />
          <div className="h-12 w-full rounded-md bg-bottle/20" />
        </div>
      </section>

      {/* Related products */}
      <section className="mx-auto max-w-6xl px-6 py-14" aria-label="Loading related products">
        <div className="mb-8 animate-pulse text-center" aria-hidden="true">
          <div className="mx-auto h-3 w-36 rounded bg-brass/20" />
          <div className="mx-auto mt-3 h-9 w-64 max-w-full rounded bg-brass/25" />
        </div>
        <ul className="grid grid-cols-2 lg:grid-cols-4 gap-x-4 sm:gap-x-6 gap-y-10">
          {Array.from({ length: 4 }).map((_, i) => (
            <li key={i}>
              <ProductCardSkeleton />
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
