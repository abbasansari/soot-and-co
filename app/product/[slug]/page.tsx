import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Breadcrumbs from "@/components/Breadcrumbs";
import ProductDetailClient from "@/components/ProductDetailClient";
import ProductCard from "@/components/ProductCard";
import { BRAND } from "@/lib/constants";
import { FREE_DELIVERY_THRESHOLD } from "@/lib/mockProducts";
import {
  getCachedProductBySlug,
  getCachedRelatedProducts,
} from "@/lib/queries/products";

type Props = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = await getCachedProductBySlug(slug);
  if (!product) return { title: "Product Not Found" };
  return {
    title: product.name,
    description: `${product.name} — ${product.category} for men. ${product.weightNote ?? ""} PKR ${product.price.toLocaleString("en-PK")}. Unstitched & stitched options, delivered nationwide across Pakistan.`,
  };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const product = await getCachedProductBySlug(slug);
  if (!product) notFound();

  const related = await getCachedRelatedProducts(product);

  const productSchema = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    alternateName: product.urduName,
    description: product.description,
    image: product.images.map((src) =>
      src.startsWith("http") ? src : `https://${BRAND.domain}${src}`
    ),
    category: product.category,
    brand: { "@type": "Brand", name: BRAND.name },
    offers: {
      "@type": "Offer",
      url: `https://${BRAND.domain}/product/${product.slug}`,
      priceCurrency: "PKR",
      price: product.price,
      availability:
        product.stockStatus === "out-of-stock"
          ? "https://schema.org/OutOfStock"
          : "https://schema.org/InStock",
      shippingDetails: {
        "@type": "OfferShippingDetails",
        shippingDestination: { "@type": "DefinedRegion", addressCountry: "PK" },
        shippingRate: {
          "@type": "MonetaryAmount",
          currency: "PKR",
          value: product.price >= FREE_DELIVERY_THRESHOLD ? 0 : 250,
        },
      },
    },
  };

  return (
    <main className="flex-1 w-full">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productSchema) }}
      />

      {/* Breadcrumb */}
      <div className="pt-2">
        <Breadcrumbs
          items={[
            { label: "Shop", href: "/shop" },
            { label: product.name },
          ]}
        />
      </div>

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
          <h2 className="font-serif text-3xl tracking-tight text-charcoal">Complete the Look</h2>
        </div>
        <ul className="grid grid-cols-2 lg:grid-cols-4 gap-x-4 sm:gap-x-6 gap-y-10">
          {related.map((relatedProduct) => (
            <li key={relatedProduct.id}>
              <ProductCard product={relatedProduct} />
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
