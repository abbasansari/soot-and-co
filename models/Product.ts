import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";
import { PRODUCT_CATEGORIES, VARIANT_SIZES } from "../lib/validation";

export type ProductCategory = (typeof PRODUCT_CATEGORIES)[number];
export type VariantSize = (typeof VARIANT_SIZES)[number];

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
    gsm: { type: String, trim: true, maxlength: 20 },
    cutLength: { type: String, default: "4.5m", trim: true, maxlength: 60 },
    careNotes: { type: String, maxlength: 2000 },
    isFeatured: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true, index: true },
    variants: { type: [variantSchema], default: [] },
  },
  { timestamps: true }
);

// Explicit unique multikey index on variant SKUs (`unique: true` on the sub-path
// asks for the same index; declaring it here keeps the guarantee obvious).
productSchema.index({ "variants.sku": 1 }, { unique: true });

// Compound indexes for the hot catalog query paths:
// category browsing sorted/filtered by price, and featured merchandising.
productSchema.index({ category: 1, isActive: 1, pricePkr: 1 });
productSchema.index({ isFeatured: 1, isActive: 1 });

export type ProductDoc = InferSchemaType<typeof productSchema> & {
  _id: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
};

export const Product: Model<ProductDoc> =
  (mongoose.models.Product as Model<ProductDoc> | undefined) ??
  mongoose.model<ProductDoc>("Product", productSchema);
