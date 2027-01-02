import Link from "next/link";

/**
 * Fabric-study panels stand in for lookbook photography until real shoots
 * land — tinted by the brand palette and textured with the shared grain.
 */
const FABRIC_STUDIES = [
  {
    name: "Giza 87",
    tone: "Ivory",
    swatch: "linear-gradient(165deg, #F5EEE0 0%, #EFE6D6 55%, #E4D8C2 100%)",
    height: "h-[76%]",
    offset: "self-start mt-6",
  },
  {
    name: "Wash & Wear",
    tone: "Sand",
    swatch: "linear-gradient(165deg, #C9AB80 0%, #B89B72 55%, #A3885C 100%)",
    height: "h-[92%]",
    offset: "self-start",
  },
  {
    name: "Pure Malmal",
    tone: "Forest",
    swatch: "linear-gradient(165deg, #2A5140 0%, #1B3B2B 55%, #12291E 100%)",
    height: "h-[70%]",
    offset: "self-start mt-12",
  },
];

export default function Hero() {
  return (
    <section className="relative w-full overflow-hidden bg-kora">
      <div className="grid lg:grid-cols-[1.1fr_1fr]">
        {/* Lookbook plate — full-bleed to the viewport edge */}
        <div className="relative min-h-[320px] sm:min-h-[440px] lg:min-h-[640px] overflow-hidden bg-sand">
          <div className="absolute inset-0 fabric-grain opacity-40" aria-hidden="true" />
          {/* Offset frame — the crop mark an editorial plate carries */}
          <div
            className="absolute inset-4 sm:inset-6 border border-bottle/20 pointer-events-none"
            aria-hidden="true"
          />
          {/* Ghost Urdu watermark */}
          <p
            dir="rtl"
            lang="ur"
            className="absolute -top-8 right-2 font-urdu text-[9rem] sm:text-[12rem] leading-none text-bottle/[0.06] select-none pointer-events-none"
            aria-hidden="true"
          >
            سوٹ
          </p>

          {/* Fabric study triptych */}
          <div className="absolute inset-0 flex items-stretch justify-center gap-3 sm:gap-5 px-8 sm:px-12 lg:px-16 pb-14 pt-8 sm:pt-10">
            {FABRIC_STUDIES.map((study, i) => (
              <figure
                key={study.name}
                className={`relative flex-1 max-w-[11rem] overflow-hidden rounded-sm border border-charcoal/10 shadow-[0_18px_36px_-18px_rgba(30,36,33,0.45)] fade-in-up ${study.height} ${study.offset}`}
                style={{ background: study.swatch, animationDelay: `${0.15 + i * 0.12}s` }}
              >
                <div className="absolute inset-0 fabric-grain opacity-30" aria-hidden="true" />
                <figcaption className="absolute inset-x-0 bottom-0 bg-kora/85 backdrop-blur-sm px-3 py-2">
                  <span className="block text-[10px] font-semibold tracking-[0.16em] uppercase text-charcoal/80">
                    {study.name}
                  </span>
                  <span className="block text-[10px] tracking-[0.12em] uppercase text-charcoal/45">
                    {study.tone}
                  </span>
                </figcaption>
              </figure>
            ))}
          </div>

          <p className="absolute left-6 sm:left-8 bottom-5 sm:bottom-7 text-[10px] font-semibold tracking-[0.28em] uppercase text-bottle/80 fade-in-up fade-in-up-delay-4">
            Lookbook Nº 01 — Summer ’27
          </p>
        </div>

        {/* Editorial copy */}
        <div className="relative flex flex-col justify-center px-6 py-14 sm:px-10 sm:py-20 lg:px-16 lg:py-24">
          <div className="flex items-center gap-4 fade-in-up">
            <p dir="rtl" lang="ur" className="font-urdu text-xl sm:text-2xl text-bottle">
              سوٹ اینڈ کو
            </p>
            <span className="h-px w-10 bg-brass/70" aria-hidden="true" />
            <p className="text-[10px] sm:text-[11px] font-semibold tracking-[0.28em] uppercase text-brass">
              Men’s Shalwar Kameez
            </p>
          </div>

          <h1 className="mt-6 font-serif text-5xl sm:text-6xl xl:text-7xl tracking-tight text-charcoal leading-[1.05] fade-in-up fade-in-up-delay-1">
            Woven to Breathe.
            <span className="block italic text-bottle mt-1">Summer ’27.</span>
          </h1>

          <p className="mt-5 max-w-md text-sm sm:text-base text-charcoal/70 leading-relaxed fade-in-up fade-in-up-delay-2">
            Unstitched suiting and ready-to-wear shalwar kameez in Egyptian
            cotton, pure lawn and wash &amp; wear — cut in Gujrat, Punjab and
            delivered nationwide.
          </p>

          <div className="mt-8 flex flex-col sm:flex-row items-stretch sm:items-center gap-3 sm:gap-4 fade-in-up fade-in-up-delay-3">
            <Link
              href="/unstitched"
              className="inline-flex min-h-12 items-center justify-center bg-bottle text-kora px-8 py-3.5 rounded-md text-sm font-semibold tracking-wide transition-[background-color,transform] hover:bg-bottle/90 touch-manipulation motion-safe:active:scale-[0.98] text-center"
            >
              Shop Unstitched
            </Link>
            <Link
              href="/stitched"
              className="inline-flex min-h-12 items-center justify-center border border-charcoal/25 text-charcoal px-8 py-3.5 rounded-md text-sm font-medium tracking-wide transition-[border-color,color,transform] hover:border-bottle hover:text-bottle touch-manipulation motion-safe:active:scale-[0.98] text-center"
            >
              Shop Stitched
            </Link>
          </div>

          <p className="mt-6 text-[11px] tracking-[0.14em] uppercase text-charcoal/45 fade-in-up fade-in-up-delay-4">
            Cash on Delivery · Free delivery above PKR 5,000 · 14-day exchange
          </p>
        </div>
      </div>
    </section>
  );
}
