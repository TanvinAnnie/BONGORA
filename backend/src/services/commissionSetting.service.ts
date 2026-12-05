
import { Types } from "mongoose";

import CommissionSetting from "../models/CommissionSetting";

export const getGlobalCommissionSetting = async () => {
  let setting = await CommissionSetting.findOne({
    settingKey: "global",
  });

  // Create the default setting if it does not exist.
  if (!setting) {
    try {
      setting = await CommissionSetting.create({
        settingKey: "global",
        commissionRate: 10,
        isActive: true,
      });
    } catch (error) {
      // Handle a possible simultaneous creation request.
      setting = await CommissionSetting.findOne({
        settingKey: "global",
      });

      if (!setting) {
        throw error;
      }
    }
  }

  return setting;
};

export const updateGlobalCommissionRate = async (
  commissionRate: number,
  adminId: Types.ObjectId,
) => {
  if (
    !Number.isFinite(commissionRate) ||
    commissionRate < 0 ||
    commissionRate > 100
  ) {
    throw new Error(
      "Commission rate must be between 0 and 100",
    );
  }

  const setting = await CommissionSetting.findOneAndUpdate(
    { settingKey: "global" },
    {
      $set: {
        commissionRate,
        isActive: true,
        updatedBy: adminId,
      },
      $setOnInsert: {
        settingKey: "global",
      },
    },
    {
      new: true,
      upsert: true,
      runValidators: true,
      setDefaultsOnInsert: true,
    },
  );

  return setting;
};
