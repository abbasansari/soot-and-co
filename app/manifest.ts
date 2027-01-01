import type { MetadataRoute } from "next";
import { BRAND, COPY } from "@/lib/constants";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${BRAND.name} — Men's Shalwar Kameez & Summer Cotton in Pakistan`,
    short_name: BRAND.name,
    description: COPY.heroEnglishSubtitle,
    start_url: "/",
    display: "standalone",
    background_color: "#F9F7F2",
    theme_color: "#1B3B2B",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
      {
        src: "/apple-icon.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  };
}
