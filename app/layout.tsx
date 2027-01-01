import type { Metadata, Viewport } from "next";
import { GoogleAnalytics } from "@next/third-parties/google";
import { Cormorant_Garamond, Plus_Jakarta_Sans, Noto_Nastaliq_Urdu } from "next/font/google";
import "./globals.css";
import { BRAND } from "@/lib/constants";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-cormorant",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jakarta",
  display: "swap",
});

const nastaliq = Noto_Nastaliq_Urdu({
  subsets: ["arabic"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-nastaliq",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(`https://${BRAND.domain}`),
  title: `${BRAND.name} — Fine Cotton & Menswear | Coming Soon`,
  description:
    "Soot & Co. is a Pakistani menswear house crafting premium summer shalwar kameez — unstitched & stitched — in pure cotton. Launching Summer 2027 with nationwide delivery across Pakistan.",
  keywords: [
    "shalwar kameez",
    "menswear Pakistan",
    "summer shalwar kameez",
    "unstitched fabric",
    "Soot & Co",
    "sootandco",
  ],
  openGraph: {
    title: `${BRAND.name} — Fine Cotton & Menswear | Coming Soon`,
    description:
      "Premium unstitched & stitched summer shalwar kameez. Launching Summer 2027 across Pakistan.",
    url: `https://${BRAND.domain}`,
    siteName: BRAND.name,
    locale: "en_PK",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: `${BRAND.name} — Fine Cotton & Menswear | Coming Soon`,
    description:
      "Premium unstitched & stitched summer shalwar kameez. Launching Summer 2027 across Pakistan.",
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#F9F7F2",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${cormorant.variable} ${jakarta.variable} ${nastaliq.variable}`}>
      <body className="min-h-screen flex flex-col">{children}</body>
      {process.env.NEXT_PUBLIC_GA_ID && (
        <GoogleAnalytics gaId={process.env.NEXT_PUBLIC_GA_ID} />
      )}
    </html>
  );
}
