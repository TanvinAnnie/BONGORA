
import mongoose, { Document, Schema, Types } from "mongoose";

export interface ICouponUsage extends Document {
  coupon: Types.ObjectId;
  customer: Types.ObjectId;
  order: Types.ObjectId;
  discountAmount: number;
  createdAt: Date;
  updatedAt: Date;
}

const couponUsageSchema = new Schema<ICouponUsage>(
  {
    coupon: {
      type: Schema.Types.ObjectId,
      ref: "Coupon",
      required: true,
    },

    customer: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    order: {
      type: Schema.Types.ObjectId,
      ref: "Order",
      required: true,
      unique: true,
    },

    discountAmount: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// Prevent duplicate coupon usage records for one order.
couponUsageSchema.index({ order: 1 }, { unique: true });

// Efficiently count coupon usage by a customer.
couponUsageSchema.index({ coupon: 1, customer: 1 });

// Efficiently retrieve usage history for a coupon.
couponUsageSchema.index({ coupon: 1, createdAt: -1 });

const CouponUsage =
  mongoose.models.CouponUsage ||
  mongoose.model<ICouponUsage>("CouponUsage", couponUsageSchema);

export default CouponUsage;
