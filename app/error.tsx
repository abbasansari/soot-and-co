"use client";

import Link from "next/link";
import { RefreshCcw } from "lucide-react";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="flex-1 flex items-center justify-center px-6 py-24">
      <div className="max-w-md text-center">
        <p className="text-xs font-medium tracking-[0.25em] uppercase text-brass">
          Something Snagged
        </p>
        <h1 className="mt-3 font-serif text-3xl sm:text-4xl text-charcoal">
          We couldn&apos;t load this page
        </h1>
        <p className="mt-3 text-sm text-charcoal/60">
          Your connection may have dropped — nothing was lost. Try again, or head
          back to the collection.
        </p>
        <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            onClick={reset}
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-md bg-charcoal px-8 text-sm font-semibold tracking-wide text-kora transition-colors hover:bg-charcoal/90 sm:w-auto"
          >
            <RefreshCcw className="h-4 w-4" aria-hidden="true" />
            Try Again
          </button>
          <Link
            href="/shop"
            className="flex min-h-12 w-full items-center justify-center rounded-md border border-charcoal/25 px-8 text-sm font-medium tracking-wide text-charcoal transition-colors hover:border-bottle hover:text-bottle sm:w-auto"
          >
            Back to the Collection
          </Link>
        </div>
      </div>
    </main>
  );
}
