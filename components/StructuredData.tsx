import { BRAND, LINKS } from "@/lib/constants";

const SITE_URL = `https://${BRAND.domain}`;

const AREA_SERVED = [
  "Pakistan",
  "Punjab",
  "Gujrat",
  "Jalalpur Jattan",
  "Lahore",
  "Faisalabad",
  "Rawalpindi",
  "Multan",
  "Sialkot",
  "Gujranwala",
  "Islamabad",
  "Karachi",
];

const organizationSchema = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: BRAND.name,
  alternateName: BRAND.urduName,
  url: SITE_URL,
  logo: `${SITE_URL}/icon.svg`,
  sameAs: [LINKS.instagram, LINKS.tiktok],
};

const localBusinessSchema = {
  "@context": "https://schema.org",
  "@type": "ClothingStore",
  name: BRAND.name,
  alternateName: BRAND.urduName,
  url: SITE_URL,
  logo: `${SITE_URL}/icon.svg`,
  image: `${SITE_URL}/opengraph-image.png`,
  description:
    "Premium unstitched & stitched men's shalwar kameez crafted in fine summer cotton, based in Gujrat & Jalalpur Jattan, Punjab, Pakistan.",
  address: {
    "@type": "PostalAddress",
    addressLocality: "Jalalpur Jattan",
    addressRegion: "Punjab",
    addressCountry: "PK",
  },
  areaServed: AREA_SERVED.map((name) => ({
    "@type": "City",
    name,
  })),
  priceRange: "PKR",
  sameAs: [LINKS.instagram, LINKS.tiktok],
};

export default function StructuredData() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(localBusinessSchema) }}
      />
    </>
  );
}
