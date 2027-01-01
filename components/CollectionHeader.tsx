interface CollectionHeaderProps {
  eyebrow: string;
  title: string;
  accent?: string;
  urdu: string;
  note: string;
}

export default function CollectionHeader({
  eyebrow,
  title,
  accent,
  urdu,
  note,
}: CollectionHeaderProps) {
  return (
    <header className="relative overflow-hidden border-b border-brass/25 pb-10 sm:pb-14">
      <div className="absolute inset-0 fabric-grain opacity-30" aria-hidden="true" />
      <div
        className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-brass/15 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-bottle/10 blur-3xl"
        aria-hidden="true"
      />

      <div className="relative max-w-3xl">
        <p className="text-xs font-medium tracking-[0.25em] uppercase text-brass">
          {eyebrow}
        </p>
        <p
          dir="rtl"
          lang="ur"
          className="mt-3 font-urdu text-2xl leading-[2] text-bottle sm:text-3xl"
        >
          {urdu}
        </p>
        <h1 className="mt-3 font-serif text-4xl leading-[1.08] text-charcoal text-balance sm:text-6xl">
          {title}
          {accent && (
            <>
              {" "}
              <span className="italic text-bottle">{accent}</span>
            </>
          )}
        </h1>
        <p className="mt-5 max-w-2xl text-sm leading-relaxed text-charcoal/70 text-pretty sm:text-base">
          {note}
        </p>
      </div>
    </header>
  );
}
