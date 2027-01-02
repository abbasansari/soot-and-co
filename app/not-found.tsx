import Link from "next/link";
import { PackageSearch } from "lucide-react";

export default function NotFound() {
  return (
    <main className="flex-1 flex items-center justify-center px-6 py-24">
      <div className="max-w-md text-center">
        <PackageSearch
          className="mx-auto h-10 w-10 text-brass"
          strokeWidth={1.25}
          aria-hidden="true"
        />
        <h1 className="mt-4 font-serif text-3xl sm:text-4xl text-charcoal">
          This page has sold out
        </h1>
        <p className="mt-3 text-sm text-charcoal/60">
          The page you&apos;re looking for doesn&apos;t exist or may have been moved.
        </p>
        <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            href="/shop"
            className="flex min-h-12 w-full items-center justify-center rounded-md bg-bottle px-8 text-sm font-medium tracking-wide text-kora transition-colors hover:bg-bottle/90 sm:w-auto"
          >
            Browse the Collection
          </Link>
          <Link
            href="/"
            className="flex min-h-12 w-full items-center justify-center rounded-md border border-charcoal/25 px-8 text-sm font-medium tracking-wide text-charcoal transition-colors hover:border-bottle hover:text-bottle sm:w-auto"
          >
            Go Home
          </Link>
        </div>
      </div>
    </main>
  );
}
