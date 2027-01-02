import Link from "next/link";

export default function Hero() {
  return (
    <section className="relative w-full overflow-hidden bg-gradient-to-br from-sand via-kora to-[#E9DFCE]">
      {/* Sunlit wash */}
      <div
        className="absolute inset-0 fabric-grain opacity-[0.35]"
        aria-hidden="true"
      />
      <div
        className="absolute -top-32 -right-24 h-96 w-96 rounded-full bg-brass/20 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="absolute -bottom-40 -left-24 h-96 w-96 rounded-full bg-bottle/10 blur-3xl"
        aria-hidden="true"
      />

      <div className="relative mx-auto max-w-6xl px-6 py-12 sm:py-24 text-center">
        <p
          dir="rtl"
          lang="ur"
          className="font-urdu text-2xl sm:text-3xl text-bottle mb-3 sm:mb-4 fade-in-up"
        >
          سوٹ اینڈ کو
        </p>
        <h1 className="font-serif text-4xl sm:text-6xl md:text-7xl text-charcoal leading-[1.1] fade-in-up fade-in-up-delay-1">
          Woven to Breathe.
          <span className="block italic text-bottle mt-2">Summer ’27.</span>
        </h1>
        <p className="mt-4 sm:mt-6 max-w-xl mx-auto text-sm sm:text-base text-charcoal/70 leading-relaxed fade-in-up fade-in-up-delay-2">
          Premium unstitched &amp; stitched menswear in Egyptian cotton, wash &amp; wear,
          pure lawn, and festive weaves — cut in Gujrat, delivered nationwide.
        </p>
        <div className="mt-6 sm:mt-9 flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4 fade-in-up fade-in-up-delay-3">
          <Link
            href="/unstitched"
            className="w-full sm:w-auto bg-bottle text-kora px-8 py-3.5 rounded-md text-sm font-medium tracking-wide hover:bg-bottle/90 transition-colors text-center"
          >
            Shop Unstitched
          </Link>
          <Link
            href="/stitched"
            className="w-full sm:w-auto border border-charcoal/25 text-charcoal px-8 py-3.5 rounded-md text-sm font-medium tracking-wide hover:border-bottle hover:text-bottle transition-colors text-center"
          >
            Shop Stitched
          </Link>
        </div>
      </div>
    </section>
  );
}
