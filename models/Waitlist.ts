import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const waitlistSchema = new Schema(
  {
    name: { type: String, trim: true, maxlength: 120 },
    contact: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      maxlength: 160,
    },
    source: { type: String, default: "coming-soon", trim: true, maxlength: 60 },
  },
  { timestamps: true }
);

export type WaitlistDoc = InferSchemaType<typeof waitlistSchema> & {
  _id: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
};

export const Waitlist: Model<WaitlistDoc> =
  (mongoose.models.Waitlist as Model<WaitlistDoc> | undefined) ??
  mongoose.model<WaitlistDoc>("Waitlist", waitlistSchema);
