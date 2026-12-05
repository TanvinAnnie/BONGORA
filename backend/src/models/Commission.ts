
import mongoose, { Document, Schema, Types } from "mongoose";

export type CommissionStatus =
  | "pending"
  | "earned"
  | "adjusted"
  | "reversed";

export interface ICommissionAdjustment {
  returnId: Types.ObjectId;
  amount: number;
  reason: string;
  adjustedBy: Types.ObjectId;
  adjustedAt: Date;
}

export interface ICommission extends Document {
  order: Types.ObjectId;
  sellerOrder: Types.ObjectId;
  seller: Types.ObjectId;
  store: Types.ObjectId;

  subtotal: number;
  discountAmount: number;
  commissionBase: number;

  commissionRate: number;
  commissionAmount: number;
  sellerEarning: number;

  status: CommissionStatus;
  adjustments: ICommissionAdjustment[];

  finalizedAt?: Date;

  createdAt: Date;
  updatedAt: Date;
}

const commissionAdjustmentSchema =
  new Schema<ICommissionAdjustment>(
    {
      returnId: {
        type: Schema.Types.ObjectId,
        ref: "Return",
        required: true,
      },
      amount: {
        type: Number,
        required: true,
        min: 0,
      },
      reason: {
        type: String,
        required: true,
        trim: true,
      },
      adjustedBy: {
        type: Schema.Types.ObjectId,
        ref: "User",
        required: true,
      },
      adjustedAt: {
        type: Date,
        default: Date.now,
      },
    },
    { _id: false },
  );

const commissionSchema = new Schema<ICommission>(
  {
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
      unique: true,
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
    commissionBase: {
      type: Number,
      required: true,
      min: 0,
    },

    commissionRate: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    commissionAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    sellerEarning: {
      type: Number,
      required: true,
      min: 0,
    },

    status: {
      type: String,
      enum: ["pending", "earned", "adjusted", "reversed"],
      default: "pending",
      required: true,
    },

    adjustments: {
      type: [commissionAdjustmentSchema],
      default: [],
    },

    finalizedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  },
);

commissionSchema.index({ seller: 1, createdAt: -1 });
commissionSchema.index({ status: 1, createdAt: -1 });
commissionSchema.index({ order: 1, seller: 1 });

const Commission = mongoose.model<ICommission>(
  "Commission",
  commissionSchema,
);

export default Commission;
