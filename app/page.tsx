import Hero from "@/components/Hero";
import CategoryStrip from "@/components/CategoryStrip";
import ProductCard from "@/components/ProductCard";
import TrustBand from "@/components/TrustBand";
import WhatsAppCallout from "@/components/WhatsAppCallout";
import { mockProducts } from "@/lib/mockProducts";

export default function Home() {
  return (
    <>
      <Hero />
      <CategoryStrip />

      {/* Best-sellers grid */}
      <section className="w-full max-w-6xl mx-auto px-6 pb-14" aria-label="Best sellers">
        <div className="text-center mb-10">
          <p className="text-xs font-medium tracking-[0.25em] uppercase text-brass mb-2">
            Most Loved
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl text-charcoal">Best Sellers</h2>
        </div>
        <ul className="grid grid-cols-2 lg:grid-cols-4 gap-x-4 sm:gap-x-6 gap-y-10">
          {mockProducts.map((product) => (
            <li key={product.id}>
              <ProductCard product={product} />
            </li>
          ))}
        </ul>
      </section>

      <TrustBand />
      <WhatsAppCallout />
    </>
  );
}
