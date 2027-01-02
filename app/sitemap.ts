import type { MetadataRoute } from "next";
import { BRAND } from "@/lib/constants";
import { connectDB } from "@/lib/db";
import { Product } from "@/models/Product";

const STATIC_ROUTES: { path: string; priority: number }[] = [
  { path: "", priority: 1.0 },
  { path: "/shop", priority: 0.95 },
  { path: "/unstitched", priority: 0.9 },
  { path: "/stitched", priority: 0.9 },
  { path: "/fabric-guide", priority: 0.8 },
  { path: "/about", priority: 0.5 },
  { path: "/contact", priority: 0.5 },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const routes: MetadataRoute.Sitemap = STATIC_ROUTES.map((route) => ({
    url: `https://${BRAND.domain}${route.path}`,
    lastModified: new Date(),
    changeFrequency: "weekly",
    priority: route.priority,
  }));

  // Product pages — best-effort; if the DB is unreachable at build/request
  // time the static routes still ship.
  try {
    await connectDB();
    const products = await Product.find({ isActive: true })
      .select({ slug: 1, updatedAt: 1 })
      .lean();
    for (const product of products) {
      routes.push({
        url: `https://${BRAND.domain}/product/${product.slug}`,
        lastModified: product.updatedAt ?? new Date(),
        changeFrequency: "weekly",
        priority: 0.8,
      });
    }
  } catch (err) {
    console.error("[sitemap] product lookup failed:", err);
  }

  return routes;
}
