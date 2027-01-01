import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";
import {
  FULFILLMENT_STATUSES,
  PAYMENT_METHODS,
} from "../lib/validation";

export type PaymentMethod = (typeof PAYMENT_METHODS)[number];
export type FulfillmentStatus = (typeof FULFILLMENT_STATUSES)[number];

const customerSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    phone: { type: String, required: true, trim: true, maxlength: 20 },
    email: { type: String, trim: true, lowercase: true, maxlength: 160 },
    city: { type: String, required: true, trim: true, maxlength: 80 },
    address: { type: String, required: true, trim: true, maxlength: 300 },
    notes: { type: String, trim: true, maxlength: 500 },
  },
  { _id: false }
);

const orderItemSchema = new Schema(
  {
    productId: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    name: { type: String, required: true },
    sku: { type: String, required: true },
    colorName: { type: String, required: true },
    size: { type: String, required: true },
    pricePkr: { type: Number, required: true, min: 0 },
    qty: { type: Number, required: true, min: 1 },
  },
  { _id: false }
);

const paymentSchema = new Schema(
  {
    method: {
      type: String,
      required: true,
      enum: PAYMENT_METHODS as unknown as string[],
    },
    subtotalPkr: { type: Number, required: true, min: 0 },
    discountPkr: { type: Number, required: true, min: 0, default: 0 },
    shippingPkr: { type: Number, required: true, min: 0 },
    totalPkr: { type: Number, required: true, min: 0 },
    isPaid: { type: Boolean, default: false },
  },
  { _id: false }
);

const fulfillmentSchema = new Schema(
  {
    status: {
      type: String,
      required: true,
      enum: FULFILLMENT_STATUSES as unknown as string[],
      default: "PENDING",
    },
    courier: { type: String, trim: true, maxlength: 80 },
    trackingNumber: { type: String, trim: true, maxlength: 80 },
  },
  { _id: false }
);

const statusHistorySchema = new Schema(
  {
    status: {
      type: String,
      required: true,
      enum: FULFILLMENT_STATUSES as unknown as string[],
    },
    note: { type: String, trim: true, maxlength: 300 },
    at: { type: Date, required: true, default: Date.now },
  },
  { _id: false }
);

const orderSchema = new Schema(
  {
    orderNumber: { type: String, required: true, unique: true, index: true, trim: true },
    // Client-generated UUID, one per checkout session. Sparse+unique so legacy
    // orders without a key never collide; retries return the existing order.
    idempotencyKey: { type: String, trim: true, maxlength: 128 },
    customer: { type: customerSchema, required: true },
    items: { type: [orderItemSchema], required: true },
    payment: { type: paymentSchema, required: true },
    fulfillment: { type: fulfillmentSchema, required: true, default: () => ({ status: "PENDING" }) },
    statusHistory: {
      type: [statusHistorySchema],
      default: () => [{ status: "PENDING", note: "Order placed", at: new Date() }],
    },
  },
  { timestamps: true }
);

orderSchema.index({ idempotencyKey: 1 }, { unique: true, sparse: true });

export type OrderDoc = InferSchemaType<typeof orderSchema> & {
  _id: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
};

export const Order: Model<OrderDoc> =
  (mongoose.models.Order as Model<OrderDoc> | undefined) ??
  mongoose.model<OrderDoc>("Order", orderSchema);
