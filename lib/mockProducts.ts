import type { Product, ProductCategory, SizeOption } from "./types";
import { SIZE_OPTIONS } from "./types";

const UNSTITCHED_ONLY: SizeOption[] = [SIZE_OPTIONS[0]];
const STITCHED_SIZES: SizeOption[] = SIZE_OPTIONS.filter(
  (option) => !option.value.startsWith("unstitched")
);
const ALL_SIZES: SizeOption[] = SIZE_OPTIONS;

export const FREE_DELIVERY_THRESHOLD = 5000; // PKR

export const mockProducts: Product[] = [
  {
    id: "ec-001",
    slug: "saawan-egyptian-cotton-suit",
    name: "Saawan Egyptian Cotton Suit",
    urduName: "سواں مصری کاٹن سوٹ",
    category: "Egyptian Cotton",
    description:
      "Our signature summer suit in 100% Giza 87 Egyptian cotton. Featherlight, breathable, and garment-dyed for a lived-in elegance that only gets softer with every wash.",
    price: 8900,
    currency: "PKR",
    gsm: 120,
    weightNote: "120 GSM — featherlight weave",
    cutLength: "4.5 Meters — Enough for XXL",
    careNotes: [
      "Machine wash cold, gentle cycle",
      "Pre-shrunk — max 3% shrinkage",
      "Do not bleach; shade dry",
    ],
    variants: [
      { colorName: "Ivory", hex: "#F3EDE2", stock: 24, sku: "EC-SW-IVR" },
      { colorName: "Sage", hex: "#9CAF88", stock: 18, sku: "EC-SW-SGE" },
      { colorName: "Navy", hex: "#2C3E50", stock: 15, sku: "EC-SW-NVY" },
    ],
    sizes: ALL_SIZES,
    images: ["/images/products/ec-001.jpg"],
    badge: "Best Seller",
    stockStatus: "in-stock",
  },
  {
    id: "ec-002",
    slug: "nilofer-cotton-malmal-suit",
    name: "Nilofer Cotton Malmal Suit",
    category: "Egyptian Cotton",
    description:
      "Double-ply malmal cotton with a soft hand-feel and subtle sheen. Cut generously at 4.5 meters so it drapes beautifully on every frame.",
    price: 7400,
    currency: "PKR",
    gsm: 100,
    weightNote: "100 GSM — airy double-ply",
    cutLength: "4.5 Meters — Enough for XXL",
    careNotes: [
      "Hand wash separately for first 2 washes",
      "Pre-shrunk — max 3% shrinkage",
      "Iron on low heat while slightly damp",
    ],
    variants: [
      { colorName: "Champagne", hex: "#E8D9BE", stock: 20, sku: "EC-NL-CHM" },
      { colorName: "Olive", hex: "#6B705C", stock: 12, sku: "EC-NL-OLV" },
      { colorName: "Rust", hex: "#A65A3C", stock: 9, sku: "EC-NL-RST" },
    ],
    sizes: ALL_SIZES,
    images: ["/images/products/ec-002.jpg"],
    stockStatus: "in-stock",
  },
  {
    id: "ww-001",
    slug: "mirage-wash-and-wear-kurta",
    name: "Mirage Wash & Wear Kurta",
    category: "Summer Wash & Wear",
    description:
      "Zero-iron cotton kurta built for Pakistani summers — throw it on after a machine wash and it still looks pressed. Relaxed straight cut.",
    price: 4500,
    currency: "PKR",
    gsm: 140,
    weightNote: "140 GSM — structured yet light",
    careNotes: [
      "Machine wash warm, tumble dry low",
      "Wrinkle-resistant — no ironing needed",
      "Colorfast for 30+ washes",
    ],
    variants: [
      { colorName: "Sky", hex: "#A8C5D6", stock: 30, sku: "WW-MG-SKY" },
      { colorName: "Sand", hex: "#D9C9A8", stock: 26, sku: "WW-MG-SND" },
      { colorName: "Charcoal", hex: "#3A3F3C", stock: 22, sku: "WW-MG-CHR" },
    ],
    sizes: STITCHED_SIZES,
    images: ["/images/products/ww-001.jpg"],
    badge: "Best Seller",
    stockStatus: "in-stock",
  },
  {
    id: "ww-002",
    slug: "darya-wash-and-wear-shalwar",
    name: "Darya Wash & Wear Shalwar",
    category: "Summer Wash & Wear",
    description:
      "Elastic-waist shalwar in breathable cotton-linen blend. Generous cut, deep pockets, and a tapered ankle that stays put through the day.",
    price: 3200,
    compareAtPrice: 3800,
    currency: "PKR",
    gsm: 160,
    weightNote: "160 GSM — cotton-linen blend",
    careNotes: [
      "Machine wash cold, inside out",
      "Tumble dry low or line dry",
      "Pre-shrunk — max 4% shrinkage",
    ],
    variants: [
      { colorName: "White", hex: "#FFFFFF", stock: 34, sku: "WW-DY-WHT" },
      { colorName: "Beige", hex: "#CBB89B", stock: 28, sku: "WW-DY-BGE" },
      { colorName: "Teal", hex: "#2F6B6B", stock: 17, sku: "WW-DY-TEA" },
    ],
    sizes: STITCHED_SIZES,
    images: ["/images/products/ww-002.jpg"],
    badge: "Sale",
    stockStatus: "in-stock",
  },
  {
    id: "lm-001",
    slug: "chandni-pure-lawn-suit",
    name: "Chandni Pure Lawn Suit",
    category: "Pure Lawn / Malmal",
    description:
      "Classic pure lawn with a crisp hand and delicate printed motif. The fabric tailors beautifully for both formal and everyday shalwar kameez.",
    price: 5200,
    currency: "PKR",
    gsm: 80,
    weightNote: "80 GSM — crisp pure lawn",
    cutLength: "4.5 Meters — Enough for XXL",
    careNotes: [
      "Dry clean recommended for first wash",
      "Pre-shrunk — max 3% shrinkage",
      "Store folded in muslin to prevent color transfer",
    ],
    variants: [
      { colorName: "Blush", hex: "#E3B7B0", stock: 22, sku: "LM-CD-BLS" },
      { colorName: "Mint", hex: "#BFE0CE", stock: 19, sku: "LM-CD-MNT" },
      { colorName: "Gold", hex: "#C9A24B", stock: 14, sku: "LM-CD-GLD" },
    ],
    sizes: UNSTITCHED_ONLY,
    images: ["/images/products/lm-001.jpg"],
    stockStatus: "in-stock",
  },
  {
    id: "lm-002",
    slug: "saath-malgoot-malmal-suit",
    name: "Saath Malgoot Malmal Suit",
    category: "Pure Lawn / Malmal",
    description:
      "Featherlight malmal weave with a subtle texture that catches the light. Designed for Pakistan's humid months — barely there, impossibly cool.",
    price: 6800,
    currency: "PKR",
    gsm: 70,
    weightNote: "70 GSM — featherlight malmal",
    cutLength: "4.5 Meters — Enough for XXL",
    careNotes: [
      "Hand wash cold, mild detergent",
      "Pre-shrunk — max 2% shrinkage",
      "Dry in shade to protect dye",
    ],
    variants: [
      { colorName: "Lilac", hex: "#C3B1D8", stock: 16, sku: "LM-SM-LLC" },
      { colorName: "Seafoam", hex: "#C4D6C5", stock: 13, sku: "LM-SM-SFM" },
      { colorName: "Onyx", hex: "#2B2B2B", stock: 11, sku: "LM-SM-ONX" },
    ],
    sizes: UNSTITCHED_ONLY,
    images: ["/images/products/lm-002.jpg"],
    badge: "New Drop",
    stockStatus: "low-stock",
  },
  {
    id: "fe-001",
    slug: "chaand-festive-embroidered-suit",
    name: "Chaand Festive Embroidered Suit",
    category: "Festive & Eid",
    description:
      "Our Eid showpiece — premium cotton lawn ground with hand-finished zardozi-inspired threadwork at the neckline and cuffs. Unstitched so your tailor makes it yours.",
    price: 8900,
    currency: "PKR",
    gsm: 90,
    weightNote: "90 GSM lawn + thread embroidery",
    cutLength: "4.5 Meters — Enough for XXL",
    careNotes: [
      "Dry clean only to protect embroidery",
      "Store in a muslin garment bag",
      "Pre-shrunk — max 3% shrinkage",
    ],
    variants: [
      { colorName: "Emerald", hex: "#1B4D3E", stock: 8, sku: "FE-CH-EMR" },
      { colorName: "Wine", hex: "#6E2434", stock: 6, sku: "FE-CH-WIN" },
      { colorName: "Midnight", hex: "#1E2421", stock: 10, sku: "FE-CH-MID" },
    ],
    sizes: UNSTITCHED_ONLY,
    images: ["/images/products/fe-001.jpg"],
    badge: "Limited",
    stockStatus: "low-stock",
  },
  {
    id: "fe-002",
    slug: "mehfil-wedding-season-kurta",
    name: "Mehfil Wedding Season Kurta",
    category: "Festive & Eid",
    description:
      "Tailored festive kurta in textured cotton-silk blend with a band collar and mother-of-pearl buttons. Stitched to measure in S–XL.",
    price: 6500,
    currency: "PKR",
    gsm: 110,
    weightNote: "110 GSM cotton-silk blend",
    careNotes: [
      "Dry clean recommended",
      "Pre-shrunk — max 3% shrinkage",
      "Hang on a padded hanger",
    ],
    variants: [
      { colorName: "Cream", hex: "#F0E6D2", stock: 14, sku: "FE-MH-CRM" },
      { colorName: "Bronze", hex: "#8A6D3B", stock: 9, sku: "FE-MH-BRN" },
      { colorName: "Plum", hex: "#5C3A4A", stock: 7, sku: "FE-MH-PLM" },
    ],
    sizes: STITCHED_SIZES,
    images: ["/images/products/fe-002.jpg"],
    badge: "New Drop",
    stockStatus: "low-stock",
  },
];

export function getProductBySlug(slug: string): Product | undefined {
  return mockProducts.find((p) => p.slug === slug);
}

export function getProductsByCategory(category: ProductCategory): Product[] {
  return mockProducts.filter((p) => p.category === category);
}

export function formatPKR(amount: number): string {
  return `PKR ${amount.toLocaleString("en-PK")}`;
}

export const URDU_CATEGORY_TAGLINES: Record<ProductCategory, string> = {
  "Egyptian Cotton": "خالص مصری کاٹن",
  "Summer Wash & Wear": "موسمی واش اینڈ ویئر کاٹن",
  "Pure Lawn / Malmal": "خالص لون و ململ",
  "Festive & Eid": "عید و تہوار کی نفاست",
};

export function getFabricLabel(product: Product): string {
  const isUnstitched = (value: string) => value.startsWith("unstitched");
  const hasUnstitched = product.sizes.some((s) => isUnstitched(s.value));
  const hasStitched = product.sizes.some((s) => !isUnstitched(s.value));
  if (hasUnstitched && hasStitched) return "Unstitched + Stitched";
  if (hasUnstitched) {
    const cut = product.sizes.find((s) => isUnstitched(s.value))?.label;
    return cut ? `${cut} Cut` : "Unstitched Cut";
  }
  return "Stitched S–XL";
}

export function getUrduTagline(product: Product): string {
  return product.urduName?.trim() || URDU_CATEGORY_TAGLINES[product.category];
}
