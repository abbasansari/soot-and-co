import type { MetadataRoute } from "next";
import { BRAND } from "@/lib/constants";

export default function sitemap(): MetadataRoute.Sitemap {
  const routes = [
    { path: "", priority: 1.0 },
    { path: "/unstitched", priority: 0.9 },
    { path: "/stitched", priority: 0.9 },
    { path: "/fabric-guide", priority: 0.8 },
  ];

  return routes.map((route) => ({
    url: `https://${BRAND.domain}${route.path}`,
    lastModified: new Date(),
    changeFrequency: "weekly",
    priority: route.priority,
  }));
}
