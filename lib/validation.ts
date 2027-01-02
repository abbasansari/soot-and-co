import { z } from "zod";

/** Pakistani mobile once spaces/dashes/parentheses are stripped: 03XXXXXXXXX, +923XXXXXXXXX, or 923XXXXXXXXX. */
export const PAKISTANI_PHONE_RE = /^(\+?92|0)?3\d{9}$/;

/** Anything that looks like an email or a phone-ish contact string. */
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const PRODUCT_CATEGORIES = [
  "egyptian-cotton",
  "wash-and-wear",
  "lawn-malmal",
  "festive-eid",
] as const;

export const VARIANT_SIZES = [
  "Unstitched 4.5m",
  "Unstitched 4.75m",
  "S",
  "M",
  "L",
  "XL",
] as const;

export const PRODUCT_COLLECTION_TYPES = ["unstitched", "stitched", "both"] as const;
export type ProductCollectionType = (typeof PRODUCT_COLLECTION_TYPES)[number];

export const PRODUCT_STATUSES = ["draft", "published"] as const;
export type ProductStatus = (typeof PRODUCT_STATUSES)[number];

const imageUrlSchema = z
  .string()
  .trim()
  .max(600)
  .refine((value) => value === "" || /^https?:\/\//.test(value), {
    message: "Image URLs must start with http:// or https://",
  });

const productImageMetaSchema = z.object({
  url: z
    .string()
    .trim()
    .max(600)
    .refine((value) => /^https?:\/\//.test(value), {
      message: "Image URLs must start with http:// or https://",
    }),
  alt: z.string().trim().max(200).optional().or(z.literal("")),
  colorName: z.string().trim().max(60).optional().or(z.literal("")),
});

const productVariantInputSchema = z.object({
  sku: z.string().trim().min(1, "SKU is required").max(60),
  colorName: z.string().trim().min(1, "Color name is required").max(60),
  colorHex: z
    .string()
    .trim()
    .regex(/^#[0-9a-fA-F]{6}([0-9a-fA-F]{2})?$/, "Use a hex color like #B89B72"),
  size: z.enum(VARIANT_SIZES),
  stock: z.number().int().min(0).max(100000),
});

/** Whole-PKR pricing: integers only, compare-at price must exceed the sale price. */
function assertUniqueSkus(
  variants: Array<{ sku: string }>,
  ctx: z.RefinementCtx
) {
  const seen = new Set<string>();
  variants.forEach((variant, index) => {
    const sku = variant.sku.toLowerCase();
    if (seen.has(sku)) {
      ctx.addIssue({
        code: "custom",
        path: ["variants", index, "sku"],
        message: `SKU "${variant.sku}" is used more than once in this product.`,
      });
    }
    seen.add(sku);
  });
}

const adminProductFields = {
  name: z.string().trim().min(2, "Title is required").max(160),
  slug: z
    .string()
    .trim()
    .max(200)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug must be lowercase letters, numbers, and dashes")
    .optional()
    .or(z.literal("")),
  urduName: z.string().trim().max(200).optional().or(z.literal("")),
  category: z.enum(PRODUCT_CATEGORIES),
  collectionType: z.enum(PRODUCT_COLLECTION_TYPES).optional(),
  pricePkr: z.number().int().min(0).max(100_000_000),
  compareAtPricePkr: z
    .number()
    .int()
    .min(0)
    .max(100_000_000)
    .optional()
    .nullable(),
  description: z.string().trim().min(10, "Description is required").max(4000),
  gsm: z.string().trim().max(20).optional().or(z.literal("")),
  weave: z.string().trim().max(200).optional().or(z.literal("")),
  cutLength: z.string().trim().max(60).optional().or(z.literal("")),
  images: z.array(imageUrlSchema).max(12).optional(),
  imageMeta: z.array(productImageMetaSchema).max(12).optional(),
  status: z.enum(PRODUCT_STATUSES).optional(),
  isActive: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
  variants: z.array(productVariantInputSchema).min(1, "Add at least one variant.").max(200),
};

function refineProductPayload(
  value: { pricePkr?: number; compareAtPricePkr?: number | null; variants?: Array<{ sku: string }> },
  ctx: z.RefinementCtx
) {
  if (value.variants) assertUniqueSkus(value.variants, ctx);
  if (
    typeof value.compareAtPricePkr === "number" &&
    typeof value.pricePkr === "number" &&
    value.compareAtPricePkr > 0 &&
    value.compareAtPricePkr <= value.pricePkr
  ) {
    ctx.addIssue({
      code: "custom",
      path: ["compareAtPricePkr"],
      message: "Compare-at price must be higher than the price.",
    });
  }
}

export const adminProductSchema = z
  .object(adminProductFields)
  .superRefine((value, ctx) => refineProductPayload(value, ctx));

/** Partial updates are merged field-by-field, so cross-field rules only apply when both sides are sent. */
export const adminProductPatchSchema = z
  .object(adminProductFields)
  .partial()
  .superRefine((value, ctx) => refineProductPayload(value, ctx));

export const PAYMENT_METHODS = [
  "COD",
  "BANK_TRANSFER",
  "JAZZCASH",
  "EASYPAISA",
] as const;

export const PREPAID_METHODS: ReadonlySet<string> = new Set([
  "BANK_TRANSFER",
  "JAZZCASH",
  "EASYPAISA",
]);

export const FULFILLMENT_STATUSES = [
  "PENDING",
  "CONFIRMED",
  "PACKED",
  "DISPATCHED",
  "DELIVERED",
  "RTO_RETURNED",
  "CANCELLED",
] as const;

export const waitlistSchema = z.object({
  name: z.string().trim().max(120).optional(),
  contact: z
    .string()
    .trim()
    .min(3, "Contact is required")
    .max(160)
    .refine(
      (v) => EMAIL_RE.test(v) || PAKISTANI_PHONE_RE.test(canonicalPkPhone(v)),
      "Enter a valid email or Pakistani WhatsApp number"
    ),
  source: z.string().trim().max(60).optional(),
});

export const orderItemSchema = z.object({
  sku: z.string().trim().min(1).max(60),
  qty: z.number().int().min(1).max(20),
  /** Optional size label (e.g. "S", "Unstitched 4.5m") — validated against the variant when present. */
  size: z.string().trim().max(30).optional(),
});

export const orderSchema = z.object({
  customer: z.object({
    name: z.string().trim().min(2, "Name is required").max(120),
    phone: z
      .string()
      .trim()
      .transform(canonicalPkPhone)
      .refine(
        (v) => PAKISTANI_PHONE_RE.test(v),
        "Enter a valid Pakistani number (03XX-XXXXXXX or +923XXXXXXXXX)"
      ),
    email: z.string().trim().email().max(160).optional().or(z.literal("")),
    city: z.string().trim().min(1, "City is required").max(80),
    address: z.string().trim().min(5, "Address is required").max(300),
    notes: z.string().trim().max(500).optional(),
  }),
  paymentMethod: z.enum(PAYMENT_METHODS),
  items: z.array(orderItemSchema).min(1, "Cart is empty").max(50),
  /** Client-generated UUID (one per checkout session) for retry-safe COD orders. */
  idempotencyKey: z.string().trim().min(8).max(128).optional(),
  /** Honeypot — must always be empty; bots that fill it get silently rejected. */
  website: z.string().max(200).optional(),
});

export const adminOrderPatchSchema = z
  .object({
    status: z.enum(FULFILLMENT_STATUSES).optional(),
    courier: z.string().trim().max(80).optional(),
    trackingNumber: z.string().trim().max(80).optional(),
    isPaid: z.boolean().optional(),
    note: z.string().trim().max(300).optional(),
  })
  .refine((v) => Object.values(v).some((x) => x !== undefined), {
    message: "Provide at least one field to update.",
  });

export const adminBulkOrderPatchSchema = z.object({
  orderIds: z.array(z.string().trim().min(1).max(40)).min(1).max(500),
  status: z.enum(FULFILLMENT_STATUSES),
  note: z.string().trim().max(300).optional(),
});

export const adminStockPatchSchema = z.object({
  sku: z.string().trim().min(1).max(60),
  stock: z.number().int().min(0).max(100000),
});

/**
 * Canonicalize a Pakistani mobile to digits-only 03XXXXXXXXX or 923XXXXXXXXX —
 * strips spaces, dashes, parentheses, and a leading "+". A bare 3XXXXXXXXX
 * national number gains the trunk "0".
 */
export function canonicalPkPhone(input: string): string {
  const cleaned = input.trim().replace(/[\s()-]/g, "").replace(/^\+/, "");
  return /^3\d{9}$/.test(cleaned) ? `0${cleaned}` : cleaned;
}

/** Normalize a Pakistani phone number to +923XXXXXXXXX. Returns null if unparseable. */
export function normalizePkPhone(input: string): string | null {
  const digits = input.replace(/\D/g, "");
  let national: string;
  if (digits.startsWith("92") && digits.length === 12) {
    national = digits.slice(2);
  } else if (digits.startsWith("0") && digits.length === 11) {
    national = digits.slice(1);
  } else if (digits.length === 10 && digits.startsWith("3")) {
    national = digits;
  } else {
    return null;
  }
  if (!/^3\d{9}$/.test(national)) return null;
  return `+92${national}`;
}

/** Digits-only comparison key for phone matching (order tracking). */
export function phoneDigits(input: string): string {
  return input.replace(/\D/g, "");
}

/** Normalize waitlist contact: lowercase email, or E.164-style PK phone. */
export function normalizeContact(input: string): string {
  const trimmed = input.trim();
  if (trimmed.includes("@")) return trimmed.toLowerCase();
  return normalizePkPhone(trimmed) ?? trimmed.toLowerCase();
}
