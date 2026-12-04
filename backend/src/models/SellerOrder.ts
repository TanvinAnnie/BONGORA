
import mongoose, { Document, Schema, Types } from "mongoose";

export type SellerOrderStatus =
  | "pending"
  | "confirmed"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled"
  | "returned";

export interface ISellerOrderItem {
  product: Types.ObjectId;
  variant: Types.ObjectId;
  productName: string;
  productImage: string;
  price: number;
  size: string;
  color: string;
  sku: string;
  quantity: number;
  subtotal: number;
  discountAmount: number;
}

export interface ISellerOrderStatusHistory {
  status: SellerOrderStatus;
  note?: string;
  changedBy?: Types.ObjectId;
  changedAt: Date;
}

export interface ISellerOrder extends Document {
  order: Types.ObjectId;
  customer: Types.ObjectId;
  seller: Types.ObjectId;
  store: Types.ObjectId;
  items: ISellerOrderItem[];
  subtotal: number;
  deliveryCharge: number;
  discountAmount: number;
  totalAmount: number;
  status: SellerOrderStatus;
  statusHistory: ISellerOrderStatusHistory[];
  returnRequestVersion: number;
  createdAt: Date;
  updatedAt: Date;
}

const sellerOrderItemSchema = new Schema<ISellerOrderItem>(
  {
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
    price: {
      type: Number,
      required: true,
      min: 0,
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
    sku: {
      type: String,
      required: true,
      trim: true,
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
    },
    subtotal: {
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
  },
  { _id: false },
);

const sellerOrderStatusHistorySchema =
  new Schema<ISellerOrderStatusHistory>(
    {
      status: {
        type: String,
        enum: [
          "pending",
          "confirmed",
          "processing",
          "shipped",
          "delivered",
          "cancelled",
          "returned",
        ],
        required: true,
      },
      note: {
        type: String,
        trim: true,
      },
      changedBy: {
        type: Schema.Types.ObjectId,
        ref: "User",
      },
      changedAt: {
        type: Date,
        default: Date.now,
      },
    },
    { _id: false },
  );

const sellerOrderSchema = new Schema<ISellerOrder>(
  {
    order: {
      type: Schema.Types.ObjectId,
      ref: "Order",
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
    items: {
      type: [sellerOrderItemSchema],
      required: true,
      validate: {
        validator: (items: ISellerOrderItem[]) => items.length > 0,
        message: "A seller order must contain at least one item",
      },
    },
    subtotal: {
      type: Number,
      required: true,
      min: 0,
    },
    deliveryCharge: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
    discountAmount: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    status: {
      type: String,
      enum: [
        "pending",
        "confirmed",
        "processing",
        "shipped",
        "delivered",
        "cancelled",
        "returned",
      ],
      default: "pending",
    },
    statusHistory: {
      type: [sellerOrderStatusHistorySchema],
      default: [],
    },
    returnRequestVersion: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
  },
);

sellerOrderSchema.index({ seller: 1, createdAt: -1 });
sellerOrderSchema.index({ customer: 1, createdAt: -1 });
sellerOrderSchema.index({ order: 1, store: 1 }, { unique: true });

const SellerOrder = mongoose.model<ISellerOrder>(
  "SellerOrder",
  sellerOrderSchema,
);

export default SellerOrder;
