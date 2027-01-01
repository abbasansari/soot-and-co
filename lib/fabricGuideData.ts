import type { ProductCategory } from "./types";

export interface FabricGuideSpecs {
  gsm: string;
  breathability: string;
  bestUse: string;
  drape: string;
  care: string[];
}

export interface FabricGuideAttribute {
  key: keyof FabricGuideSpecs;
  label: string;
}

export interface FabricGuideFabric {
  category: ProductCategory;
  name: string;
  urduName: string;
  summary: string;
  specs: FabricGuideSpecs;
}

export const FABRIC_GUIDE_ATTRIBUTES: FabricGuideAttribute[] = [
  { key: "gsm", label: "Weight / GSM" },
  { key: "breathability", label: "Breathability" },
  { key: "bestUse", label: "Best Months / Use" },
  { key: "drape", label: "Drape & Feel" },
  { key: "care", label: "Care & Shrinkage" },
];

export const FABRIC_GUIDE_FABRICS: FabricGuideFabric[] = [
  {
    category: "Egyptian Cotton",
    name: "Egyptian Cotton",
    urduName: "مصری کاٹن",
    summary:
      "Long-staple Giza-style cotton with a soft hand, open weave, and a calm drape for humid Punjab summers.",
    specs: {
      gsm: "100–120 GSM",
      breathability: "Excellent — airy, open weave",
      bestUse: "May–August",
      drape: "Soft, fluid, lived-in elegance",
      care: [
        "Machine wash cold on a gentle cycle",
        "Pre-shrunk — max 3% shrinkage",
        "Iron low while slightly damp",
        "Avoid bleach and shade dry",
      ],
    },
  },
  {
    category: "Summer Wash & Wear",
    name: "Summer Wash & Wear",
    urduName: "واش اینڈ ویئر",
    summary:
      "Structured cotton and cotton-linen weaves made for office days, commutes, and laundry-day ease.",
    specs: {
      gsm: "140–160 GSM",
      breathability: "Very good — stable, breathable structure",
      bestUse: "Office, commute, daily wear",
      drape: "Crisp, easy, low-maintenance",
      care: [
        "Machine wash warm and tumble dry low",
        "Wrinkle-resistant — little or no ironing",
        "Colorfast for 30+ washes",
        "Pre-shrunk — max 4% shrinkage",
      ],
    },
  },
  {
    category: "Pure Lawn / Malmal",
    name: "Pure Lawn / Malmal",
    urduName: "خالص لون و ململ",
    summary:
      "Ultra-lightweight cottons with a crisp finish, made for heatwaves and polished everyday dressing.",
    specs: {
      gsm: "70–90 GSM",
      breathability: "Exceptional — featherlight airflow",
      bestUse: "Peak summer, formal daily wear",
      drape: "Crisp finish with delicate surface detail",
      care: [
        "Cold hand wash or gentle machine cycle",
        "Dry in shade to protect dye",
        "Pre-shrunk — max 2–3% shrinkage",
        "Store folded in muslin",
      ],
    },
  },
  {
    category: "Festive & Eid",
    name: "Festive & Eid Blends",
    urduName: "عید و تہوار کی نفاست",
    summary:
      "Occasion-ready cotton blends with subtle sheen, embroidery detail, and a formal drape for celebrations.",
    specs: {
      gsm: "90–110 GSM",
      breathability: "Good — breathable cotton base",
      bestUse: "Eid, weddings, formal gatherings",
      drape: "Subtle sheen, structured formal drape",
      care: [
        "Dry clean recommended for embroidery",
        "Gentle cold wash only if the label allows",
        "Store in a muslin garment bag",
        "Pre-shrunk — max 3% shrinkage",
      ],
    },
  },
];

export const CUT_GUIDE = {
  unstitched: {
    title: "Unstitched 4.5m",
    urduName: "ان سٹچڈ کٹ",
    summary:
      "One generous length for your darzi to shape around your exact frame.",
    points: [
      "4.5 meters is enough for a kameez, shalwar, and comfortable ease",
      "Ample allowance for up to XXL and beyond",
      "Share chest, shoulder, and length measurements before cutting",
      "Mark the shoulder line first, then keep 1–2 inches spare",
    ],
  },
  stitched: {
    title: "Stitched S–XL",
    urduName: "سٹچڈ ریڈی ٹو ویئر",
    summary:
      "Precision-cut in Gujrat for customers who want the fit without the tailoring wait.",
    points: [
      "Available in S, M, L, and XL",
      "Reinforced seams and clean button plackets",
      "Breathable collars made for summer wear",
      "Choose the closest size; exchanges are available within 14 days",
    ],
  },
  shrinkageTip:
    "Before cutting, soak the fabric in cold water for 2–3 hours, air dry it completely, then mark and cut. This relaxes the fibers and helps the finished suit keep its shape.",
} as const;

export const CARE_GUIDE = {
  dos: [
    "Wash cold with mild detergent",
    "Dry in shade, never in direct sunlight",
    "Use a medium steam iron",
    "Store folded in muslin or a clean cotton bag",
  ],
  donts: [
    "Avoid harsh bleach or whitening agents",
    "Do not wring embroidered or embellished pieces",
    "Do not iron on high heat",
    "Do not store damp fabric",
  ],
} as const;
