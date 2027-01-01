import { Ruler } from "lucide-react";

interface Props {
  gsm?: number;
  weightNote?: string;
  weaveNote?: string;
  cutLength?: string;
  careNotes: string[];
}

export default function FabricSpecs({ gsm, weightNote, weaveNote, cutLength, careNotes }: Props) {
  const hasSpecs = gsm || weightNote || weaveNote || cutLength || careNotes.length > 0;
  if (!hasSpecs) return null;

  const sections = [
    {
      title: "Fabric Composition & GSM",
      body: (
        <>
          {gsm && <p>• {gsm} GSM weave</p>}
          {weightNote && <p>• {weightNote}</p>}
          {weaveNote && <p>• {weaveNote}</p>}
          <p>• 100% premium cotton — breathable for May–August heat</p>
        </>
      ),
    },
    {
      title: "Cut Length",
      body: cutLength ? <p>• {cutLength}</p> : <p>• Standard 4.5m unstitched cut</p>,
    },
    {
      title: "Shrinkage & Care",
      body: (
        <ul className="space-y-1">
          {careNotes.map((note) => (
            <li key={note}>• {note}</li>
          ))}
        </ul>
      ),
    },
    {
      title: "Delivery & Exchange",
      body: (
        <>
          <p>• Dispatched from Gujrat within 48–72 hours via nationwide couriers</p>
          <p>• Cash on Delivery & bank transfer (5% off) accepted</p>
          <p>• Easy 14-day exchange on unworn pieces with tags intact</p>
        </>
      ),
    },
  ];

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
            <div className="mt-3 text-sm text-charcoal/70 leading-relaxed space-y-1 pl-1">
              {s.body}
            </div>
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
