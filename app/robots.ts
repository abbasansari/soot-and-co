import type { MetadataRoute } from "next";
import { BRAND } from "@/lib/constants";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/admin/", "/checkout", "/order-confirmation", "/track"],
    },
    sitemap: `https://${BRAND.domain}/sitemap.xml`,
  };
}
