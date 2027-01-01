import { BRAND, COPY } from "@/lib/constants";

export default function Header() {
  return (
    <header className="relative z-10 w-full max-w-3xl mx-auto px-6 pt-14 pb-4 text-center">
      <p
        dir="rtl"
        lang="ur"
        className="font-urdu text-2xl leading-[2.2] text-bottle fade-in-up"
      >
        {BRAND.urduMark}
      </p>
      <h1 className="font-serif text-3xl sm:text-4xl tracking-[0.18em] text-charcoal fade-in-up fade-in-up-delay-1">
        {BRAND.name.toUpperCase()}
      </h1>
      <div className="mx-auto mt-4 h-px w-16 bg-brass/70" aria-hidden="true" />
    </header>
  );
}
