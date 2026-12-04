
import mongoose, { Document, Schema, Types } from "mongoose";

export type ReviewStatus = "pending" | "approved" | "rejected";

export interface IReview extends Document {
  customer: Types.ObjectId;
  product: Types.ObjectId;
  sellerOrder: Types.ObjectId;
  rating: number;
  comment: string;
  status: ReviewStatus;
  moderatedBy?: Types.ObjectId;
  moderatedAt?: Date;
  moderationNote?: string;
  createdAt: Date;
  updatedAt: Date;
}

const reviewSchema = new Schema<IReview>(
  {
    customer: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    product: {
      type: Schema.Types.ObjectId,
      ref: "Product",
      required: true,
      index: true,
    },

    sellerOrder: {
      type: Schema.Types.ObjectId,
      ref: "SellerOrder",
      required: true,
      index: true,
    },

    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
      validate: {
        validator: Number.isInteger,
        message: "Rating must be a whole number between 1 and 5.",
      },
    },

    comment: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 1000,
    },

    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
      index: true,
    },

    moderatedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },

    moderatedAt: {
      type: Date,
    },

    moderationNote: {
      type: String,
      trim: true,
      maxlength: 500,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// One customer can review a product only once.
reviewSchema.index(
  { customer: 1, product: 1 },
  { unique: true }
);

// Efficient product review listing.
reviewSchema.index({
  product: 1,
  status: 1,
  createdAt: -1,
});

const Review = mongoose.model<IReview>("Review", reviewSchema);

export default Review;
