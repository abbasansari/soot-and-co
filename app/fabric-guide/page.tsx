import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  MessageCircle,
  Ruler,
  Scissors,
  Shirt,
  X,
} from "lucide-react";
import {
  CARE_GUIDE,
  CUT_GUIDE,
  FABRIC_GUIDE_ATTRIBUTES,
  FABRIC_GUIDE_FABRICS,
} from "@/lib/fabricGuideData";
import { BRAND, LINKS } from "@/lib/constants";

const DESCRIPTION =
  "Compare Soot & Co. summer fabrics by GSM, breathability, drape, and care — plus unstitched vs stitched guidance for Pakistan's May–August heat.";

export const metadata: Metadata = {
  title: "Fabric & Care Guide",
  description: DESCRIPTION,
  openGraph: {
    title: `Fabric & Care Guide | ${BRAND.name}`,
    description: DESCRIPTION,
    url: `https://${BRAND.domain}/fabric-guide`,
    type: "website",
  },
};

function SpecValue({ value }: { value: string | string[] }) {
  if (Array.isArray(value)) {
    return (
      <ul className="space-y-1.5">
        {value.map((item) => (
          <li key={item} className="flex gap-2">
            <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-brass" aria-hidden="true" />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    );
  }

  return <span>{value}</span>;
}

export default function FabricGuidePage() {
  return (
    <div className="flex-1 w-full">
      <header className="relative overflow-hidden border-b border-brass/25">
        <div className="absolute inset-0 fabric-grain opacity-30" aria-hidden="true" />
        <div
          className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-brass/15 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="absolute -bottom-32 -left-20 h-72 w-72 rounded-full bg-bottle/10 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
          <p className="text-xs font-medium tracking-[0.25em] uppercase text-brass">
            Fabric &amp; Care Guide
          </p>
          <p
            dir="rtl"
            lang="ur"
            className="mt-4 font-urdu text-2xl leading-[2] text-bottle sm:text-3xl"
          >
            کپڑے اور دیکھ بھال کی رہنمائی
          </p>
          <h1 className="mt-4 max-w-4xl font-serif text-4xl leading-[1.08] text-charcoal text-balance sm:text-6xl">
            Summer fabric, <span className="italic text-bottle">explained properly.</span>
          </h1>
          <p className="mt-6 max-w-2xl text-sm leading-relaxed text-charcoal/70 text-pretty sm:text-base">
            At Soot &amp; Co., fabric is the product. Our Punjab and Gujrat
            partners prioritize long-staple cotton, pre-shrinking, colorfast dyeing,
            and weaves that move with the heat — so a suit feels calm in May and
            polished by August.
          </p>
        </div>
      </header>

      <div className="mx-auto max-w-6xl space-y-16 px-4 py-12 sm:px-6 sm:py-16">
        <section aria-labelledby="fabric-comparison">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-[0.25em] uppercase text-brass">
              Compare the collection
            </p>
            <h2
              id="fabric-comparison"
              className="mt-3 font-serif text-3xl text-charcoal sm:text-4xl"
            >
              Choose by heat, drape, and care.
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-charcoal/65 sm:text-base">
              Every Soot &amp; Co. weave is selected for May–August wear, then
              pre-shrunk and checked for colorfastness before it reaches your
              tailor or wardrobe.
            </p>
          </div>

          <div className="mt-8 grid gap-4 lg:hidden">
            {FABRIC_GUIDE_FABRICS.map((fabric) => (
              <article
                key={fabric.category}
                className="rounded-xl border border-brass/25 bg-sand/60 p-5"
              >
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <h3 className="font-serif text-2xl text-charcoal">
                      {fabric.name}
                    </h3>
                    <p
                      dir="rtl"
                      lang="ur"
                      className="mt-1 font-urdu text-lg leading-[1.8] text-bottle"
                    >
                      {fabric.urduName}
                    </p>
                  </div>
                  <span className="w-fit rounded-full border border-brass/35 px-3 py-1 text-[11px] font-medium tracking-[0.14em] uppercase text-charcoal/60">
                    {fabric.category}
                  </span>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-charcoal/65">
                  {fabric.summary}
                </p>

                <dl className="mt-5 space-y-4">
                  {FABRIC_GUIDE_ATTRIBUTES.map((attribute) => (
                    <div
                      key={attribute.key}
                      className="border-t border-brass/20 pt-3"
                    >
                      <dt className="text-xs font-medium tracking-[0.16em] uppercase text-charcoal/50">
                        {attribute.label}
                      </dt>
                      <dd className="mt-1 text-sm leading-relaxed text-charcoal/75">
                        <SpecValue value={fabric.specs[attribute.key]} />
                      </dd>
                    </div>
                  ))}
                </dl>
              </article>
            ))}
          </div>

          <div className="mt-8 hidden overflow-x-auto rounded-xl border border-brass/25 bg-kora lg:block">
            <table className="w-full min-w-[1040px] border-collapse text-left">
              <thead>
                <tr className="border-b border-brass/30 bg-sand/70">
                  <th className="w-44 px-5 py-4 align-top text-xs font-medium tracking-[0.16em] uppercase text-charcoal/50">
                    Fabric
                  </th>
                  {FABRIC_GUIDE_FABRICS.map((fabric) => (
                    <th
                      key={fabric.category}
                      className="px-5 py-4 align-top"
                      scope="col"
                    >
                      <span className="block font-serif text-xl text-charcoal">
                        {fabric.name}
                      </span>
                      <span
                        dir="rtl"
                        lang="ur"
                        className="mt-1 block font-urdu text-base leading-[1.7] text-bottle"
                      >
                        {fabric.urduName}
                      </span>
                      <span className="mt-3 block max-w-[15rem] text-xs leading-relaxed text-charcoal/55">
                        {fabric.summary}
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {FABRIC_GUIDE_ATTRIBUTES.map((attribute, index) => (
                  <tr
                    key={attribute.key}
                    className={index % 2 === 1 ? "bg-sand/40" : "bg-kora"}
                  >
                    <th
                      scope="row"
                      className="px-5 py-4 align-top text-xs font-medium tracking-[0.16em] uppercase text-charcoal/50"
                    >
                      {attribute.label}
                    </th>
                    {FABRIC_GUIDE_FABRICS.map((fabric) => (
                      <td
                        key={fabric.category}
                        className="px-5 py-4 align-top text-sm leading-relaxed text-charcoal/75"
                      >
                        <SpecValue value={fabric.specs[attribute.key]} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section aria-labelledby="cut-guide">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-[0.25em] uppercase text-brass">
              Unstitched vs. stitched
            </p>
            <h2 id="cut-guide" className="mt-3 font-serif text-3xl text-charcoal sm:text-4xl">
              Pick the cut that fits your routine.
            </h2>
          </div>

          <div className="mt-8 grid gap-5 lg:grid-cols-2">
            <article className="rounded-xl border border-brass/25 bg-sand/60 p-6">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-bottle/10 text-bottle">
                  <Ruler className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="font-serif text-2xl text-charcoal">
                    {CUT_GUIDE.unstitched.title}
                  </h3>
                  <p
                    dir="rtl"
                    lang="ur"
                    className="font-urdu text-base leading-[1.8] text-bottle"
                  >
                    {CUT_GUIDE.unstitched.urduName}
                  </p>
                </div>
              </div>
              <p className="mt-4 text-sm leading-relaxed text-charcoal/65">
                {CUT_GUIDE.unstitched.summary}
              </p>
              <ul className="mt-5 space-y-3">
                {CUT_GUIDE.unstitched.points.map((point) => (
                  <li key={point} className="flex gap-3 text-sm text-charcoal/75">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-bottle" aria-hidden="true" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </article>

            <article className="rounded-xl border border-brass/25 bg-sand/60 p-6">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-bottle/10 text-bottle">
                  <Shirt className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="font-serif text-2xl text-charcoal">
                    {CUT_GUIDE.stitched.title}
                  </h3>
                  <p
                    dir="rtl"
                    lang="ur"
                    className="font-urdu text-base leading-[1.8] text-bottle"
                  >
                    {CUT_GUIDE.stitched.urduName}
                  </p>
                </div>
              </div>
              <p className="mt-4 text-sm leading-relaxed text-charcoal/65">
                {CUT_GUIDE.stitched.summary}
              </p>
              <ul className="mt-5 space-y-3">
                {CUT_GUIDE.stitched.points.map((point) => (
                  <li key={point} className="flex gap-3 text-sm text-charcoal/75">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-bottle" aria-hidden="true" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </article>
          </div>

          <div className="mt-5 flex gap-4 rounded-xl border border-brass/30 bg-kora p-5 sm:p-6">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brass/15 text-charcoal">
              <Scissors className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h3 className="font-serif text-xl text-charcoal">Shrinkage tip</h3>
              <p className="mt-2 text-sm leading-relaxed text-charcoal/70">
                {CUT_GUIDE.shrinkageTip}
              </p>
            </div>
          </div>
        </section>

        <section aria-labelledby="care-guide">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-[0.25em] uppercase text-brass">
              Simple care
            </p>
            <h2 id="care-guide" className="mt-3 font-serif text-3xl text-charcoal sm:text-4xl">
              Do&apos;s &amp; don&apos;ts for summer cotton.
            </h2>
          </div>

          <div className="mt-8 grid gap-4 lg:grid-cols-2">
            <article className="rounded-xl bg-bottle p-6 text-kora">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-kora/10">
                  <Check className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="font-serif text-2xl">Do</h3>
              </div>
              <ul className="mt-5 space-y-3">
                {CARE_GUIDE.dos.map((item) => (
                  <li key={item} className="flex gap-3 text-sm leading-relaxed text-kora/85">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-brass" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </article>

            <article className="rounded-xl border border-brass/25 bg-sand/60 p-6">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brass/15 text-charcoal">
                  <X className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="font-serif text-2xl text-charcoal">Don&apos;t</h3>
              </div>
              <ul className="mt-5 space-y-3">
                {CARE_GUIDE.donts.map((item) => (
                  <li key={item} className="flex gap-3 text-sm leading-relaxed text-charcoal/75">
                    <X className="mt-0.5 h-4 w-4 shrink-0 text-brass" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </article>
          </div>
        </section>

        <section
          className="rounded-2xl bg-charcoal p-6 text-kora sm:p-8"
          aria-labelledby="fabric-cta"
        >
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-xl">
              <p className="text-xs font-medium tracking-[0.25em] uppercase text-brass">
                Ready when you are
              </p>
              <h2 id="fabric-cta" className="mt-3 font-serif text-3xl sm:text-4xl">
                Choose your cut.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-kora/70">
                Browse the unstitched 4.5m collection for custom tailoring, or
                shop stitched sizes for an easier ready-to-wear fit.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row lg:flex-col xl:flex-row">
              <Link
                href="/unstitched"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-md bg-kora px-6 py-3 text-sm font-medium text-charcoal transition-colors hover:bg-sand"
              >
                Shop Unstitched
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/stitched"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-md border border-kora/30 px-6 py-3 text-sm font-medium text-kora transition-colors hover:bg-kora/10"
              >
                Shop Stitched
              </Link>
              <a
                href={LINKS.whatsapp}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-md bg-whatsapp px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-whatsapp/90"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                WhatsApp {LINKS.whatsappNumber}
              </a>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
