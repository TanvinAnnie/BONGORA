
import mongoose, { Document, Schema, Types } from "mongoose";

export interface ICommissionSetting extends Document {
  settingKey: string;
  commissionRate: number;
  isActive: boolean;
  updatedBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const commissionSettingSchema = new Schema<ICommissionSetting>(
  {
    settingKey: {
      type: String,
      required: true,
      unique: true,
      default: "global",
      immutable: true,
      trim: true,
    },
    commissionRate: {
      type: Number,
      required: true,
      default: 10,
      min: 0,
      max: 100,
    },
    isActive: {
      type: Boolean,
      required: true,
      default: true,
    },
    updatedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
  },
  {
    timestamps: true,
  },
);

const CommissionSetting = mongoose.model<ICommissionSetting>(
  "CommissionSetting",
  commissionSettingSchema,
);

export default CommissionSetting;
