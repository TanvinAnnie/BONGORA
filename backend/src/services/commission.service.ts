
import mongoose, { ClientSession, Types } from "mongoose";

import Commission from "../models/Commission";
import CommissionSetting from "../models/CommissionSetting";
import { ISellerOrder } from "../models/SellerOrder";
import { IReturn } from "../models/Return";

const roundMoney = (amount: number): number => {
  return Math.round((amount + Number.EPSILON) * 100) / 100;
};

// Create Commission when a SellerOrder is delivered.
export const createCommissionForDeliveredSellerOrder = async (
  sellerOrder: ISellerOrder,
  session: ClientSession,
) => {
  if (sellerOrder.status !== "delivered") {
    throw new Error(
      "Commission can only be created for delivered seller orders.",
    );
  }

  // Prevent duplicate commission records.
  const existingCommission = await Commission.findOne({
    sellerOrder: sellerOrder._id,
  }).session(session);

  if (existingCommission) {
    return existingCommission;
  }

  // Validate financial information.
  if (
    !Number.isFinite(sellerOrder.subtotal) ||
    !Number.isFinite(sellerOrder.discountAmount) ||
    sellerOrder.subtotal < 0 ||
    sellerOrder.discountAmount < 0 ||
    sellerOrder.discountAmount > sellerOrder.subtotal
  ) {
    throw new Error(
      "Invalid seller order financial information for commission calculation.",
    );
  }

  // Get the active global commission setting.
  let setting = await CommissionSetting.findOne({
    settingKey: "global",
    isActive: true,
  }).session(session);

  // Create default 10% setting if it does not exist.
  if (!setting) {
    const createdSettings = await CommissionSetting.create(
      [
        {
          settingKey: "global",
          commissionRate: 10,
          isActive: true,
        },
      ],
      { session },
    );

    setting = createdSettings[0] ?? null;
  }

  if (!setting) {
    throw new Error(
      "Unable to retrieve global commission settings.",
    );
  }

  const commissionRate = setting.commissionRate;

  const commissionBase = roundMoney(
    sellerOrder.subtotal - sellerOrder.discountAmount,
  );

  const commissionAmount = roundMoney(
    (commissionBase * commissionRate) / 100,
  );

  const sellerEarning = roundMoney(
    commissionBase - commissionAmount,
  );

  // Create commission record inside the current transaction.
  const createdCommissions = await Commission.create(
    [
      {
        order: sellerOrder.order,
        sellerOrder: sellerOrder._id,
        seller: sellerOrder.seller,
        store: sellerOrder.store,

        subtotal: sellerOrder.subtotal,
        discountAmount: sellerOrder.discountAmount,
        commissionBase,

        commissionRate,
        commissionAmount,
        sellerEarning,

        status: "earned",
        finalizedAt: new Date(),
      },
    ],
    { session },
  );

  const commission = createdCommissions[0];

  if (!commission) {
    throw new Error("Failed to create commission record.");
  }

  return commission;
};

// Adjust Commission when an Admin completes a refund.
export const adjustCommissionForRefund = async (
  returnRequest: IReturn,
  adminId: string,
  session: ClientSession,
) => {
  if (!Types.ObjectId.isValid(adminId)) {
    throw new Error("Invalid admin ID.");
  }

  if (returnRequest.status !== "received") {
    throw new Error(
      "Commission can only be adjusted for received return requests.",
    );
  }

  if (
    !Number.isFinite(returnRequest.refundAmount) ||
    returnRequest.refundAmount <= 0
  ) {
    throw new Error("Invalid refund amount for commission adjustment.");
  }

  // Find the Commission for this SellerOrder.
  const commission = await Commission.findOne({
    sellerOrder: returnRequest.sellerOrder,
  }).session(session);

  if (!commission) {
    throw new Error(
      "Commission record not found for this seller order.",
    );
  }

  // Prevent duplicate adjustment for the same Return request.
  const alreadyAdjusted = commission.adjustments.some(
    (adjustment) =>
      adjustment.returnId.toString() ===
      returnRequest._id.toString(),
  );

  if (alreadyAdjusted) {
    throw new Error(
      "Commission has already been adjusted for this return request.",
    );
  }

  if (
    commission.status === "reversed" ||
    commission.commissionBase <= 0
  ) {
    throw new Error(
      "Commission has already been fully reversed.",
    );
  }

  const refundAmount = roundMoney(returnRequest.refundAmount);

  if (refundAmount > commission.commissionBase) {
    throw new Error(
      "Refund amount exceeds the remaining commission base.",
    );
  }

  // Calculate proportional commission adjustment.
  const commissionAdjustment = roundMoney(
    (refundAmount * commission.commissionRate) / 100,
  );

  const sellerEarningAdjustment = roundMoney(
    refundAmount - commissionAdjustment,
  );

  const remainingCommissionBase = roundMoney(
    commission.commissionBase - refundAmount,
  );

  const remainingCommissionAmount = roundMoney(
    commission.commissionAmount - commissionAdjustment,
  );

  const remainingSellerEarning = roundMoney(
    commission.sellerEarning - sellerEarningAdjustment,
  );

  if (
    remainingCommissionAmount < 0 ||
    remainingSellerEarning < 0
  ) {
    throw new Error(
      "Invalid commission adjustment calculation.",
    );
  }

  // Update financial values.
  commission.commissionBase = remainingCommissionBase;
  commission.commissionAmount = remainingCommissionAmount;
  commission.sellerEarning = remainingSellerEarning;

  // Record adjustment history.
  commission.adjustments.push({
    returnId: returnRequest._id as Types.ObjectId,
    amount: commissionAdjustment,
    reason: `Refund adjustment for return ${returnRequest._id.toString()}`,
    adjustedBy: new Types.ObjectId(adminId),
    adjustedAt: new Date(),
  });

  // Mark fully refunded commission as reversed.
  commission.status =
    remainingCommissionBase === 0 ? "reversed" : "adjusted";

  await commission.save({ session });

  return commission;
};

// Get commission by SellerOrder ID.
export const getCommissionBySellerOrder = async (
  sellerOrderId: string,
) => {
  if (!mongoose.Types.ObjectId.isValid(sellerOrderId)) {
    throw new Error("Invalid seller order ID.");
  }

  return Commission.findOne({
    sellerOrder: new mongoose.Types.ObjectId(sellerOrderId),
  });
};
