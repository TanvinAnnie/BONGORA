
import type { Response } from "express";
import mongoose from "mongoose";

import type { AuthRequest } from "../middlewares/auth.middleware";
import Commission from "../models/Commission";
import CommissionSetting from "../models/CommissionSetting";

// GET /api/admin/commissions
export const getAllCommissionsController = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(
      100,
      Math.max(1, Number(req.query.limit) || 10),
    );

    const filter: Record<string, unknown> = {};

    const status = req.query.status;
    const sellerId = req.query.sellerId;

    if (
      typeof status === "string" &&
      ["pending", "earned", "adjusted", "reversed"].includes(status)
    ) {
      filter.status = status;
    }

    if (typeof sellerId === "string") {
      if (!mongoose.Types.ObjectId.isValid(sellerId)) {
        res.status(400).json({
          success: false,
          message: "Invalid seller ID",
        });
        return;
      }

      filter.seller = new mongoose.Types.ObjectId(sellerId);
    }

    const [commissions, total] = await Promise.all([
      Commission.find(filter)
        .populate("seller", "name email")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),

      Commission.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      message: "Commissions fetched successfully",
      data: {
        commissions,
        pagination: {
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit),
        },
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Failed to fetch commissions",
    });
  }
};

// GET /api/admin/commissions/summary
export const getAdminCommissionSummaryController = async (
  _req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const summary = await Commission.aggregate([
      {
        $group: {
          _id: null,
          totalCommission: { $sum: "$commissionAmount" },
          totalSellerEarning: { $sum: "$sellerEarning" },
          totalRecords: { $sum: 1 },
          earnedRecords: {
            $sum: {
              $cond: [{ $eq: ["$status", "earned"] }, 1, 0],
            },
          },
          adjustedRecords: {
            $sum: {
              $cond: [{ $eq: ["$status", "adjusted"] }, 1, 0],
            },
          },
          reversedRecords: {
            $sum: {
              $cond: [{ $eq: ["$status", "reversed"] }, 1, 0],
            },
          },
        },
      },
    ]);

    res.status(200).json({
      success: true,
      message: "Commission summary fetched successfully",
      data: summary[0] ?? {
        totalCommission: 0,
        totalSellerEarning: 0,
        totalRecords: 0,
        earnedRecords: 0,
        adjustedRecords: 0,
        reversedRecords: 0,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Failed to fetch commission summary",
    });
  }
};

// GET /api/admin/commissions/settings
export const getCommissionSettingsController = async (
  _req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const setting = await CommissionSetting.findOne({
      settingKey: "global",
    }).lean();

    res.status(200).json({
      success: true,
      message: "Commission settings fetched successfully",
      data: setting ?? {
        settingKey: "global",
        commissionRate: 10,
        isActive: true,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Failed to fetch commission settings",
    });
  }
};

// PATCH /api/admin/commissions/settings
export const updateCommissionSettingsController = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const commissionRate = req.body?.commissionRate;

    if (
      typeof commissionRate !== "number" ||
      !Number.isFinite(commissionRate) ||
      commissionRate < 0 ||
      commissionRate > 100
    ) {
      res.status(400).json({
        success: false,
        message: "Commission rate must be a number between 0 and 100",
      });
      return;
    }

    const setting = await CommissionSetting.findOneAndUpdate(
      { settingKey: "global" },
      {
        $set: {
          commissionRate,
          isActive: true,
          updatedBy: new mongoose.Types.ObjectId(req.user!.id),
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

    res.status(200).json({
      success: true,
      message: "Commission rate updated successfully",
      data: setting,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Failed to update commission settings",
    });
  }
};
