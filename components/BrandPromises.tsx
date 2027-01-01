import { Droplets, Shirt, Truck } from "lucide-react";
import { COPY } from "@/lib/constants";

const ICONS = [Droplets, Shirt, Truck] as const;

export default function BrandPromises() {
  return (
    <section className="w-full max-w-4xl mx-auto px-6 py-14" aria-label="Brand promises">
      <h2 className="sr-only">Why Soot & Co.</h2>
      <ul className="grid grid-cols-1 sm:grid-cols-3 gap-10 sm:gap-6 text-center">
        {COPY.promises.map((promise, i) => {
          const Icon = ICONS[i];
          return (
            <li
              key={promise.title}
              className="fade-in-up"
              style={{ animationDelay: `${0.6 + i * 0.15}s` }}
            >
              <Icon
                className="mx-auto h-6 w-6 text-bottle mb-4"
                strokeWidth={1.5}
                aria-hidden="true"
              />
              <h3 className="font-serif text-lg text-charcoal mb-2">{promise.title}</h3>
              <p className="text-sm leading-relaxed text-charcoal/70">{promise.description}</p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
