
import mongoose, { Document, Schema, Types } from "mongoose";

export type ReturnStatus =
  | "pending"
  | "approved"
  | "rejected"
  | "received"
  | "refunded"
  | "cancelled";

export type ReturnReason =
  | "defective"
  | "wrong_item"
  | "wrong_size"
  | "not_as_described"
  | "quality_issue"
  | "other";

export interface IReturn extends Document {
  returnNumber: string;

  order: Types.ObjectId;
  sellerOrder: Types.ObjectId;
  customer: Types.ObjectId;
  seller: Types.ObjectId;
  store: Types.ObjectId;

  product: Types.ObjectId;
  variant: Types.ObjectId;

  productName: string;
  productImage: string;
  sku: string;
  size: string;
  color: string;

  quantity: number;
  unitPrice: number;
  discountAmount: number;
  refundAmount: number;

  reason: ReturnReason;
  description?: string;
  evidenceImages: string[];

  status: ReturnStatus;

  sellerNote?: string;
  adminNote?: string;

  reviewedBy?: Types.ObjectId;
  reviewedAt?: Date;

  adminReviewedBy?: Types.ObjectId;
  adminReviewedAt?: Date;

  receivedAt?: Date;
  refundedAt?: Date;

  createdAt: Date;
  updatedAt: Date;
}

const returnSchema = new Schema<IReturn>(
  {
    returnNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },

    order: {
      type: Schema.Types.ObjectId,
      ref: "Order",
      required: true,
      index: true,
    },

    sellerOrder: {
      type: Schema.Types.ObjectId,
      ref: "SellerOrder",
      required: true,
      index: true,
    },

    customer: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    seller: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    store: {
      type: Schema.Types.ObjectId,
      ref: "Store",
      required: true,
    },

    product: {
      type: Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },

    variant: {
      type: Schema.Types.ObjectId,
      ref: "ProductVariant",
      required: true,
    },

    productName: {
      type: String,
      required: true,
      trim: true,
    },

    productImage: {
      type: String,
      required: true,
      trim: true,
    },

    sku: {
      type: String,
      required: true,
      trim: true,
    },

    size: {
      type: String,
      required: true,
      trim: true,
    },

    color: {
      type: String,
      required: true,
      trim: true,
    },

    quantity: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isInteger,
        message: "Return quantity must be a whole number",
      },
    },

    unitPrice: {
      type: Number,
      required: true,
      min: 0,
    },

    discountAmount: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },

    refundAmount: {
      type: Number,
      required: true,
      min: 0,
    },

    reason: {
      type: String,
      enum: [
        "defective",
        "wrong_item",
        "wrong_size",
        "not_as_described",
        "quality_issue",
        "other",
      ],
      required: true,
    },

    description: {
      type: String,
      trim: true,
      maxlength: 1000,
    },

    evidenceImages: {
      type: [String],
      default: [],
      validate: {
        validator: (images: string[]) => images.length <= 5,
        message: "Maximum 5 evidence images are allowed",
      },
    },

    status: {
      type: String,
      enum: [
        "pending",
        "approved",
        "rejected",
        "received",
        "refunded",
        "cancelled",
      ],
      default: "pending",
      index: true,
    },

    sellerNote: {
      type: String,
      trim: true,
      maxlength: 500,
    },

    adminNote: {
      type: String,
      trim: true,
      maxlength: 500,
    },

    reviewedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },

    reviewedAt: Date,

    adminReviewedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },

    adminReviewedAt: Date,

    receivedAt: Date,

    refundedAt: Date,
  },
  {
    timestamps: true,
  },
);

returnSchema.index({ customer: 1, createdAt: -1 });
returnSchema.index({ seller: 1, status: 1, createdAt: -1 });
returnSchema.index({ status: 1, createdAt: -1 });

const Return = mongoose.model<IReturn>("Return", returnSchema);

export default Return;
