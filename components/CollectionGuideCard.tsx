import Link from "next/link";
import { ArrowRight } from "lucide-react";

interface CollectionGuideCardProps {
  title: string;
  description: string;
}

export default function CollectionGuideCard({
  title,
  description,
}: CollectionGuideCardProps) {
  return (
    <Link
      href="/fabric-guide"
      className="group mt-12 flex flex-col gap-5 rounded-xl border border-brass/30 bg-sand/60 p-5 transition-colors hover:border-bottle/50 sm:flex-row sm:items-center sm:justify-between sm:p-6"
    >
      <div className="max-w-2xl">
        <p className="text-xs font-medium tracking-[0.22em] uppercase text-brass">
          Fabric &amp; care
        </p>
        <h2 className="mt-2 font-serif text-2xl text-charcoal transition-colors group-hover:text-bottle sm:text-3xl">
          {title}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-charcoal/65">
          {description}
        </p>
      </div>
      <span className="flex shrink-0 items-center gap-2 text-sm font-medium text-bottle">
        View GSM &amp; care details
        <ArrowRight
          className="h-4 w-4 transition-transform group-hover:translate-x-1"
          aria-hidden="true"
        />
      </span>
    </Link>
  );
}
