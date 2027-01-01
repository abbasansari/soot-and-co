import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ChevronRight } from "lucide-react";
import ProductDetailClient from "@/components/ProductDetailClient";
import ProductCard from "@/components/ProductCard";
import { getProductBySlug, mockProducts, formatPKR } from "@/lib/mockProducts";

export function generateStaticParams() {
  return mockProducts.map((p) => ({ slug: p.slug }));
}

export const dynamicParams = false;

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = getProductBySlug(slug);
  if (!product) return { title: "Product Not Found" };
  return {
    title: product.name,
    description: `${product.name} — ${product.category} for men. ${product.weightNote ?? ""} ${formatPKR(product.price)}. Unstitched & stitched options, delivered nationwide across Pakistan.`,
  };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const product = getProductBySlug(slug);
  if (!product) notFound();

  const related = mockProducts
    .filter((p) => p.id !== product.id)
    .sort((a, b) =>
      a.category === product.category ? -1 : b.category === product.category ? 1 : 0
    )
    .slice(0, 4);

  return (
    <main className="flex-1 w-full">
      {/* Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="mx-auto max-w-6xl px-6 pt-8 pb-2"
      >
        <ol className="flex items-center gap-1.5 text-xs text-charcoal/55">
          <li>
            <Link href="/" className="hover:text-bottle transition-colors">
              Home
            </Link>
          </li>
          <li aria-hidden="true">
            <ChevronRight className="h-3 w-3" />
          </li>
          <li>
            <Link href="/shop" className="hover:text-bottle transition-colors">
              Shop
            </Link>
          </li>
          <li aria-hidden="true">
            <ChevronRight className="h-3 w-3" />
          </li>
          <li className="text-charcoal font-medium truncate max-w-[200px] sm:max-w-xs">
            {product.name}
          </li>
        </ol>
      </nav>

      {/* Gallery + info */}
      <section className="mx-auto max-w-6xl px-6 pt-6 pb-4">
        <ProductDetailClient product={product} />
      </section>

      {/* Related products */}
      <section className="mx-auto max-w-6xl px-6 py-14" aria-label="Related products">
        <div className="text-center mb-8">
          <p className="text-xs font-medium tracking-[0.25em] uppercase text-brass mb-2">
            You May Also Like
          </p>
          <h2 className="font-serif text-3xl text-charcoal">Complete the Look</h2>
        </div>
        <ul className="grid grid-cols-2 lg:grid-cols-4 gap-x-4 sm:gap-x-6 gap-y-10">
          {related.map((p) => (
            <li key={p.id}>
              <ProductCard product={p} />
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
