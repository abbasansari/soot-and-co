import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const CART_TTL_MS = 1000 * 60 * 60 * 24 * 30; // 30 days

const cartItemSchema = new Schema(
  {
    sku: { type: String, required: true, trim: true, maxlength: 60 },
    qty: { type: Number, required: true, min: 1, max: 99 },
    size: { type: String, trim: true, maxlength: 30 },
  },
  { _id: false }
);

const cartSchema = new Schema(
  {
    sessionId: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true,
      maxlength: 120,
    },
    items: { type: [cartItemSchema], default: [] },
    expiresAt: {
      type: Date,
      required: true,
      default: () => new Date(Date.now() + CART_TTL_MS),
    },
  },
  { timestamps: { createdAt: false, updatedAt: true } }
);

// MongoDB TTL index: abandoned carts are auto-deleted ~30 days after creation.
cartSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export type CartDoc = InferSchemaType<typeof cartSchema> & {
  _id: mongoose.Types.ObjectId;
  updatedAt: Date;
};

export const Cart: Model<CartDoc> =
  (mongoose.models.Cart as Model<CartDoc> | undefined) ??
  mongoose.model<CartDoc>("Cart", cartSchema);
