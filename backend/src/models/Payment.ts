
import mongoose, { Document, Schema, Types } from "mongoose";

export type PaymentMethod = "cod" | "simulated";

export type PaymentStatus =
  | "pending"
  | "paid"
  | "failed"
  | "refunded";

export interface IPayment extends Document {
  order: Types.ObjectId;
  customer: Types.ObjectId;
  paymentMethod: PaymentMethod;
  transactionId?: string;
  amount: number;
  status: PaymentStatus;
  attemptNumber: number;
  verifiedAt?: Date;
  failureReason?: string;
  createdAt: Date;
  updatedAt: Date;
}

const paymentSchema = new Schema<IPayment>(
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

    paymentMethod: {
      type: String,
      enum: ["cod", "simulated"],
      required: true,
    },

    transactionId: {
      type: String,
      trim: true,
      sparse: true,
    },

    amount: {
      type: Number,
      required: true,
      min: 0,
    },

    status: {
      type: String,
      enum: ["pending", "paid", "failed", "refunded"],
      default: "pending",
    },

    attemptNumber: {
      type: Number,
      required: true,
      min: 1,
    },

    verifiedAt: {
      type: Date,
    },

    failureReason: {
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

paymentSchema.index({ order: 1, attemptNumber: 1 }, { unique: true });
paymentSchema.index({ customer: 1, createdAt: -1 });

const Payment = mongoose.model<IPayment>("Payment", paymentSchema);

export default Payment;
