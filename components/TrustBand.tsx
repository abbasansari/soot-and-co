import { ShieldCheck, ArrowLeftRight, Truck } from "lucide-react";

const ITEMS = [
  {
    icon: ShieldCheck,
    title: "Pre-Shrunk & Colorfast",
    description: "Quality-tested summer cotton & wash-and-wear weaves.",
  },
  {
    icon: ArrowLeftRight,
    title: "Easy 14-Day Exchange",
    description: "Wrong size or shade? Swap it within 14 days.",
  },
  {
    icon: Truck,
    title: "48–72h Dispatch from Gujrat",
    description: "Fast nationwide delivery via trusted couriers.",
  },
];

export default function TrustBand() {
  return (
    <section
      className="w-full bg-sand/70 border-y border-brass/25"
      aria-label="Shopping assurances"
    >
      <ul className="mx-auto max-w-6xl px-6 py-12 grid grid-cols-1 sm:grid-cols-3 gap-8 sm:gap-6">
        {ITEMS.map(({ icon: Icon, title, description }) => (
          <li key={title} className="flex flex-col items-center text-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-bottle/10 text-bottle">
              <Icon className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
            </span>
            <h3 className="font-serif text-lg text-charcoal">{title}</h3>
            <p className="text-sm text-charcoal/65 leading-relaxed max-w-xs">
              {description}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
