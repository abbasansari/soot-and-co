import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";
import { PRODUCT_CATEGORIES, PRODUCT_COLLECTION_TYPES, VARIANT_SIZES } from "../lib/validation";

export type ProductCategory = (typeof PRODUCT_CATEGORIES)[number];
export type VariantSize = (typeof VARIANT_SIZES)[number];
export type ProductCollectionType = (typeof PRODUCT_COLLECTION_TYPES)[number];

const variantSchema = new Schema(
  {
    sku: { type: String, required: true, unique: true, trim: true, maxlength: 60 },
    colorName: { type: String, required: true, trim: true, maxlength: 60 },
    colorHex: { type: String, required: true, trim: true, maxlength: 9 },
    size: {
      type: String,
      required: true,
      enum: VARIANT_SIZES as unknown as string[],
    },
    stock: { type: Number, required: true, min: 0, default: 0 },
    images: { type: [String], default: [] },
  },
  { _id: false }
);

const imageMetaSchema = new Schema(
  {
    url: { type: String, required: true, trim: true, maxlength: 600 },
    alt: { type: String, trim: true, maxlength: 200 },
    colorName: { type: String, trim: true, maxlength: 60 },
  },
  { _id: false }
);

const productSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 160 },
    slug: { type: String, required: true, unique: true, index: true, trim: true, lowercase: true },
    category: {
      type: String,
      required: true,
      enum: PRODUCT_CATEGORIES as unknown as string[],
    },
    description: { type: String, required: true, maxlength: 4000 },
    urduTagline: { type: String, trim: true, maxlength: 200 },
    pricePkr: { type: Number, required: true, min: 0 },
    compareAtPricePkr: { type: Number, min: 0, default: null },
    gsm: { type: String, trim: true, maxlength: 20 },
    weave: { type: String, trim: true, maxlength: 200 },
    cutLength: { type: String, default: "4.5m", trim: true, maxlength: 60 },
    images: { type: [String], default: [] },
    imageMeta: { type: [imageMetaSchema], default: [] },
    status: {
      type: String,
      enum: ["draft", "published"],
      default: "published",
      index: true,
    },
    collectionType: {
      type: String,
      enum: PRODUCT_COLLECTION_TYPES as unknown as string[],
      default: "unstitched",
      index: true,
    },
    careNotes: { type: String, maxlength: 2000 },
    isFeatured: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true, index: true },
    variants: { type: [variantSchema], default: [] },
  },
  { timestamps: true }
);

// NOTE: `variants.sku` already declares `unique: true` on the sub-path, which
// creates the multikey index — do not add a second `schema.index()` for it.

// Compound indexes for the hot catalog query paths:
// category browsing sorted/filtered by price, and featured merchandising.
productSchema.index({ category: 1, isActive: 1, pricePkr: 1 });
productSchema.index({ isFeatured: 1, isActive: 1 });
productSchema.index({ collectionType: 1, isActive: 1 });

export type ProductDoc = InferSchemaType<typeof productSchema> & {
  _id: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
};

export const Product: Model<ProductDoc> =
  (mongoose.models.Product as Model<ProductDoc> | undefined) ??
  mongoose.model<ProductDoc>("Product", productSchema);
