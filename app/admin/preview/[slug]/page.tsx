import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, Eye } from "lucide-react";
import { ADMIN_SESSION_COOKIE, isAdminSessionToken } from "@/lib/adminSession";
import { getAdminProductBySlug } from "@/lib/queries/products";
import ProductDetailClient from "@/components/ProductDetailClient";

export const metadata: Metadata = {
  title: "Product Preview",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ slug: string }>;
};

export default async function AdminProductPreviewPage({ params }: Props) {
  const cookieStore = await cookies();
  if (!isAdminSessionToken(cookieStore.get(ADMIN_SESSION_COOKIE)?.value)) {
    redirect("/admin/login");
  }

  const { slug } = await params;
  const product = await getAdminProductBySlug(slug);
  if (!product) notFound();

  return (
    <div className="min-h-screen bg-kora">
      <div className="sticky top-0 z-40 flex items-center justify-between gap-3 border-b border-brass/40 bg-kora/95 px-4 py-3 backdrop-blur">
        <div className="flex min-w-0 items-center gap-3">
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center border border-brass/50 bg-white/70 text-bottle">
            <Eye className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-brass">
              Soot &amp; Co. — Draft Preview
            </p>
            <p className="truncate font-serif text-lg leading-6 text-bottle">{product.name}</p>
          </div>
        </div>
        <a
          href="/admin"
          className="inline-flex shrink-0 items-center gap-2 border border-brass/60 bg-white/70 px-3 py-2 text-xs font-bold uppercase tracking-[0.12em] text-charcoal transition hover:border-bottle hover:text-bottle"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Admin
        </a>
      </div>
      <p className="border-b border-brass/30 bg-sand/70 px-4 py-2 text-center text-xs text-charcoal/70">
        Previewing exactly as the storefront renders it — including drafts and inactive products. Not visible to customers.
      </p>
      <ProductDetailClient product={product} />
    </div>
  );
}
