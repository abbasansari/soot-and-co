import { Ruler } from "lucide-react";

interface Props {
  gsm?: number;
  weightNote?: string;
  weaveNote?: string;
  cutLength?: string;
  careNotes: string[];
  /** True when the product sells an unstitched cut — drives the default cut note. */
  hasUnstitched?: boolean;
}

/** Case/space-insensitive dedupe so no spec row ever renders twice. */
function dedupe(rows: (string | undefined | null)[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const row of rows) {
    const text = row?.trim();
    if (!text) continue;
    const key = text.toLowerCase().replace(/\s+/g, " ");
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(text);
  }
  return out;
}

export default function FabricSpecs({ gsm, weightNote, weaveNote, cutLength, careNotes, hasUnstitched = true }: Props) {
  // weightNote already carries the GSM figure on live catalog data
  // ("{gsm} GSM"), so prefer it over the bare gsm row to avoid a duplicate.
  const fabricRows = dedupe([
    weightNote ?? (gsm ? `${gsm} GSM weave` : undefined),
    weaveNote,
    "100% premium cotton — breathable for May–August heat",
  ]);
  const cutRows = dedupe([
    cutLength ?? (hasUnstitched ? "Standard 4.5m unstitched cut" : undefined),
  ]);
  const careRows = dedupe(careNotes);

  const sections = [
    { title: "Fabric Composition & GSM", rows: fabricRows },
    { title: "Cut Length", rows: cutRows },
    { title: "Shrinkage & Care", rows: careRows },
    {
      title: "Delivery & Exchange",
      rows: [
        "Dispatched from Gujrat within 48–72 hours via nationwide couriers",
        "Cash on Delivery & bank transfer (5% off) accepted",
        "Easy 14-day exchange on unworn pieces with tags intact",
      ],
    },
  ].filter((section) => section.rows.length > 0);

  if (sections.length === 0) return null;

  return (
    <section className="w-full max-w-4xl mx-auto px-6 py-12" aria-label="Fabric specifications">
      <h2 className="font-serif text-2xl sm:text-3xl text-charcoal mb-6 text-center">
        Exact Fabric Specs
      </h2>
      <div className="divide-y divide-brass/25 border-y border-brass/25">
        {sections.map((s) => (
          <details key={s.title} className="group py-4">
            <summary className="flex cursor-pointer list-none items-center justify-between text-sm sm:text-base font-medium text-charcoal hover:text-bottle transition-colors [&::-webkit-details-marker]:hidden">
              {s.title}
              <span className="text-brass transition-transform group-open:rotate-45 text-xl leading-none">
                +
              </span>
            </summary>
            <ul className="mt-3 text-sm text-charcoal/70 leading-relaxed space-y-1 pl-1">
              {s.rows.map((row) => (
                <li key={row}>• {row}</li>
              ))}
            </ul>
          </details>
        ))}
      </div>
      <p className="mt-4 flex items-center justify-center gap-2 text-xs text-charcoal/50">
        <Ruler className="h-3.5 w-3.5" aria-hidden="true" />
        Measurements in inches — see the Size Guide above for chart details.
      </p>
    </section>
  );
}
