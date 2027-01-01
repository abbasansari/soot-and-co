import type { Metadata } from "next";
import Link from "next/link";
import { MapPin, Ruler, Sun } from "lucide-react";
import CollectionHeader from "@/components/CollectionHeader";
import { BRAND } from "@/lib/constants";

const DESCRIPTION =
  "Soot & Co. is a Gujrat-based summer menswear label making honest 4.5m unstitched cuts and precision stitched suits in breathable cotton weaves.";

export const metadata: Metadata = {
  title: "About Us",
  description: DESCRIPTION,
  openGraph: {
    title: `About Us | ${BRAND.name}`,
    description: DESCRIPTION,
    url: `https://${BRAND.domain}/about`,
    type: "website",
  },
};

const PILLARS = [
  {
    icon: Ruler,
    title: "Honest Yardage",
    description: "Full 4.5m pre-shrunk cuts, never short-measured.",
  },
  {
    icon: Sun,
    title: "Built for the Heat",
    description: "Fabrics tested specifically for May–August Punjab summers.",
  },
  {
    icon: MapPin,
    title: "Crafted Locally",
    description: "Sourced, inspected, and dispatched directly from Gujrat.",
  },
];

export default function AboutPage() {
  return (
    <div className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
      <CollectionHeader
        eyebrow="About Us"
        title="Woven in Gujrat."
        accent="Tailored for Pakistani Summers."
        urdu="ہمارا تعارف"
        note="A Punjab-based summer menswear label built on honest yardage, breathable weaves, and direct dispatch from Gujrat."
      />

      <section className="mt-14 grid gap-8 lg:grid-cols-[0.85fr_1.15fr] lg:gap-14">
        <div>
          <p
            dir="rtl"
            lang="ur"
            className="font-urdu text-2xl leading-[2] text-bottle"
          >
            ہمارا مزاج سادہ ہے — اچھا کپڑا، صاف کٹائی، اور صاف قیمت۔
          </p>
          <blockquote className="mt-6 font-serif text-2xl leading-snug text-charcoal sm:text-3xl">
            “Good summer clothing should feel calm on the body and arrive on
            time.”
          </blockquote>
        </div>

        <div className="space-y-5 text-sm leading-relaxed text-charcoal/70 sm:text-base">
          <p>
            Soot &amp; Co. began in Jalalpur Jattan, Gujrat, where fabric is
            more than material — it is livelihood, heat, and hospitality. We
            started with a simple frustration: summer suits were either too
            heavy, too short, or too expensive once you paid a tailor.
          </p>
          <p>
            So we built the label around honest yardage. Every unstitched suit
            arrives as a full 4.5-meter length — pre-shrunk, colorfast, and
            ample for up to XXL — in breathable Egyptian cotton, wash &amp;
            wear, pure lawn/malmal, and festive blends.
          </p>
          <p>
            Each piece is sourced, inspected, and dispatched directly from
            Gujrat, keeping quality close to the work and pricing fair for the
            families who wear it through Punjab summers.
          </p>
        </div>
      </section>

      <section aria-labelledby="brand-pillars" className="mt-16 sm:mt-20">
        <div className="max-w-2xl">
          <p className="text-xs font-medium tracking-[0.25em] uppercase text-brass">
            What we stand for
          </p>
          <h2 id="brand-pillars" className="mt-3 font-serif text-3xl text-charcoal sm:text-4xl">
            Three promises behind every cut.
          </h2>
        </div>

        <ul className="mt-8 grid gap-5 md:grid-cols-3">
          {PILLARS.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <li
                key={pillar.title}
                className="rounded-xl border border-brass/25 bg-sand/60 p-6"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-bottle/10 text-bottle">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="mt-5 font-serif text-2xl text-charcoal">
                  {pillar.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-charcoal/65">
                  {pillar.description}
                </p>
              </li>
            );
          })}
        </ul>
      </section>

      <section
        className="mt-16 rounded-2xl bg-charcoal p-6 text-kora sm:p-8"
        aria-labelledby="about-cta"
      >
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-xl">
            <p className="text-xs font-medium tracking-[0.25em] uppercase text-brass">
              Explore the label
            </p>
            <h2 id="about-cta" className="mt-3 font-serif text-3xl sm:text-4xl">
              See the fabric in person.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-kora/70">
              Browse the 4.5m unstitched collection, shop precision stitched
              sizes, or reach out if you need help choosing the right weave.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row lg:flex-col xl:flex-row">
            <Link
              href="/unstitched"
              className="inline-flex min-h-12 items-center justify-center rounded-md bg-kora px-6 py-3 text-sm font-medium text-charcoal transition-colors hover:bg-sand"
            >
              Shop Unstitched
            </Link>
            <Link
              href="/stitched"
              className="inline-flex min-h-12 items-center justify-center rounded-md border border-kora/30 px-6 py-3 text-sm font-medium text-kora transition-colors hover:bg-kora/10"
            >
              Shop Stitched
            </Link>
            <Link
              href="/contact"
              className="inline-flex min-h-12 items-center justify-center rounded-md border border-kora/30 px-6 py-3 text-sm font-medium text-kora transition-colors hover:bg-kora/10"
            >
              Contact Us
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
