import type { Metadata, Viewport } from "next";
import { GoogleAnalytics } from "@next/third-parties/google";
import { Cormorant_Garamond, Plus_Jakarta_Sans, Noto_Nastaliq_Urdu } from "next/font/google";
import "./globals.css";
import { BRAND } from "@/lib/constants";
import StructuredData from "@/components/StructuredData";
import Navbar from "@/components/Navbar";
import CartDrawer from "@/components/CartDrawer";
import Footer from "@/components/Footer";
import WhatsAppButton from "@/components/WhatsAppButton";
import { CartProvider } from "@/context/CartContext";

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
  title: {
    default: `${BRAND.name} — Men's Shalwar Kameez & Summer Cotton in Pakistan | Coming Soon`,
    template: "%s | Soot & Co.",
  },
  description:
    "Premium unstitched & stitched men's shalwar kameez crafted in fine summer cotton. Based in Gujrat & Jalalpur Jattan, Punjab — delivering nationwide to Lahore, Islamabad, Faisalabad, Rawalpindi, Multan, and Karachi. Launching Summer 2027.",
  keywords: [
    "men's shalwar kameez Pakistan",
    "unstitched cotton suit Pakistan",
    "stitched shalwar kameez Punjab",
    "summer menswear Gujrat",
    "Jalalpur Jattan clothing brand",
    "Egyptian cotton shalwar kameez",
    "men's wash and wear Pakistan",
    "Soot & Co.",
  ],
  alternates: {
    canonical: `https://${BRAND.domain}`,
  },
  openGraph: {
    title: `${BRAND.name} — Men's Shalwar Kameez & Summer Cotton in Pakistan | Coming Soon`,
    description:
      "Premium unstitched & stitched men's shalwar kameez crafted in fine summer cotton. Based in Gujrat & Jalalpur Jattan, Punjab — delivering nationwide across Pakistan. Launching Summer 2027.",
    url: `https://${BRAND.domain}`,
    siteName: BRAND.name,
    locale: "en_PK",
    alternateLocale: ["ur_PK"],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: `${BRAND.name} — Men's Shalwar Kameez & Summer Cotton in Pakistan | Coming Soon`,
    description:
      "Premium unstitched & stitched men's shalwar kameez crafted in fine summer cotton. Delivering nationwide across Pakistan. Launching Summer 2027.",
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
      <body className="min-h-screen flex flex-col">
        <StructuredData />
        <CartProvider>
          <Navbar />
          <main className="flex-1 flex flex-col">{children}</main>
          <Footer />
          <WhatsAppButton />
          <CartDrawer />
        </CartProvider>
      </body>
      {process.env.NEXT_PUBLIC_GA_ID && (
        <GoogleAnalytics gaId={process.env.NEXT_PUBLIC_GA_ID} />
      )}
    </html>
  );
}
