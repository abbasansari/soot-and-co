import Hero from "@/components/Hero";
import Marquee from "@/components/Marquee";
import CategoryStrip from "@/components/CategoryStrip";
import ProductCard from "@/components/ProductCard";
import TrustBand from "@/components/TrustBand";
import WhatsAppCallout from "@/components/WhatsAppCallout";
import { mockProducts } from "@/lib/mockProducts";
import { getCachedProducts } from "@/lib/queries/products";

export default async function Home() {
  const featured = await getCachedProducts({ featured: true });
  // No featured picks yet → show the full catalog; DB unreachable → fixtures.
  const catalog =
    featured.length > 0
      ? featured
      : await getCachedProducts().then((all) => (all.length > 0 ? all : mockProducts));
  const products = catalog.slice(0, 8);

  return (
    <>
      <Hero />
      <Marquee />
      <CategoryStrip products={catalog} />

      {/* Best-sellers grid */}
      <section className="w-full max-w-6xl mx-auto px-6 pb-14" aria-label="Best sellers">
        <div className="text-center mb-10">
          <p className="text-xs font-medium tracking-[0.25em] uppercase text-brass mb-2">
            Most Loved
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl tracking-tight text-charcoal">Best Sellers</h2>
        </div>
        <ul className="grid grid-cols-2 lg:grid-cols-4 gap-x-4 sm:gap-x-6 gap-y-10">
          {products.map((product) => (
            <li key={product.id}>
              <ProductCard product={product} />
            </li>
          ))}
        </ul>
      </section>

      <Marquee />
      <TrustBand />
      <WhatsAppCallout />
    </>
  );
}
