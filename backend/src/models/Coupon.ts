
import mongoose, { Document, Schema, Types } from "mongoose";

export type CouponDiscountType = "percentage" | "fixed";

export type CouponApplicability = "all" | "specific_products";

export interface ICoupon extends Document {
  code: string;
  description?: string;

  discountType: CouponDiscountType;
  discountValue: number;
  maxDiscountAmount?: number;

  minOrderAmount: number;

  applicability: CouponApplicability;
  eligibleProducts: Types.ObjectId[];

  usageLimit: number;
  usageCount: number;
  perUserLimit: number;

  startsAt: Date;
  expiresAt: Date;

  isActive: boolean;

  createdBy: Types.ObjectId;

  createdAt: Date;
  updatedAt: Date;
}

const couponSchema = new Schema<ICoupon>(
  {
    code: {
      type: String,
      required: [true, "Coupon code is required."],
      unique: true,
      uppercase: true,
      trim: true,
      minlength: 3,
      maxlength: 30,
    },

    description: {
      type: String,
      trim: true,
      maxlength: 250,
    },

    discountType: {
      type: String,
      enum: ["percentage", "fixed"],
      required: true,
    },

    discountValue: {
      type: Number,
      required: true,
      min: 0.01,
    },

    maxDiscountAmount: {
      type: Number,
      min: 0,
    },

    minOrderAmount: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },

    applicability: {
      type: String,
      enum: ["all", "specific_products"],
      default: "all",
      required: true,
    },

    eligibleProducts: [
      {
        type: Schema.Types.ObjectId,
        ref: "Product",
      },
    ],

    usageLimit: {
      type: Number,
      required: true,
      min: 1,
    },

    usageCount: {
      type: Number,
      default: 0,
      min: 0,
    },

    perUserLimit: {
      type: Number,
      default: 1,
      min: 1,
    },

    startsAt: {
      type: Date,
      required: true,
    },

    expiresAt: {
      type: Date,
      required: true,
    },

    isActive: {
      type: Boolean,
      default: true,
    },

    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// Unique Coupon Code
couponSchema.index({ code: 1 }, { unique: true });

// Coupon Expiry and Active Status Lookup
couponSchema.index({ isActive: 1, startsAt: 1, expiresAt: 1 });

// Coupon Product Eligibility Lookup
couponSchema.index({ eligibleProducts: 1 });

const Coupon =
  mongoose.models.Coupon ||
  mongoose.model<ICoupon>("Coupon", couponSchema);

export default Coupon;