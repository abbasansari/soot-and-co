import Link from "next/link";
import type { ProductCategory } from "@/lib/types";
import { mockProducts } from "@/lib/mockProducts";

const CATEGORIES: { name: ProductCategory; tagline: string }[] = [
  { name: "Egyptian Cotton", tagline: "Giza-grade breathability" },
  { name: "Summer Wash & Wear", tagline: "Zero-iron ease" },
  { name: "Pure Lawn / Malmal", tagline: "Crisp & featherlight" },
  { name: "Festive & Eid", tagline: "Occasion-ready weaves" },
];

export default function CategoryStrip() {
  return (
    <section className="w-full max-w-6xl mx-auto px-6 py-14" aria-label="Shop by fabric">
      <div className="text-center mb-10">
        <p className="text-xs font-medium tracking-[0.25em] uppercase text-brass mb-2">
          Fabric First
        </p>
        <h2 className="font-serif text-3xl sm:text-4xl text-charcoal">
          Choose Your Cloth
        </h2>
      </div>
      <ul className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        {CATEGORIES.map((cat) => {
          const count = mockProducts.filter((p) => p.category === cat.name).length;
          return (
            <li key={cat.name}>
              <Link
                href={`/shop?category=${encodeURIComponent(cat.name)}`}
                className="group block h-full rounded-lg border border-brass/25 bg-sand/60 p-6 text-center transition-all hover:border-bottle/50 hover:shadow-md hover:-translate-y-0.5"
              >
                <p className="font-serif text-lg sm:text-xl text-charcoal group-hover:text-bottle transition-colors leading-snug">
                  {cat.name}
                </p>
                <p className="mt-2 text-xs text-charcoal/55">{cat.tagline}</p>
                <p className="mt-3 text-[11px] font-medium tracking-widest uppercase text-brass">
                  {count} {count === 1 ? "piece" : "pieces"}
                </p>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
