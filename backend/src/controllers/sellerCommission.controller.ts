
import type { Response } from "express";
import mongoose from "mongoose";

import type { AuthRequest } from "../middlewares/auth.middleware";
import Commission from "../models/Commission";

// GET /api/seller/commissions
export const getMyCommissionsController = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const sellerId = req.user!.id;

    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(
      100,
      Math.max(1, Number(req.query.limit) || 10),
    );

    const filter: Record<string, unknown> = {
      seller: new mongoose.Types.ObjectId(sellerId),
    };

    const status = req.query.status;

    if (
      typeof status === "string" &&
      ["pending", "earned", "adjusted", "reversed"].includes(status)
    ) {
      filter.status = status;
    }

    const [commissions, total] = await Promise.all([
      Commission.find(filter)
        .populate("sellerOrder", "status createdAt")
        .populate("order", "orderNumber")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),

      Commission.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      message: "Your commissions fetched successfully",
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
          : "Failed to fetch your commissions",
    });
  }
};

// GET /api/seller/commissions/summary
export const getMyCommissionSummaryController = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const sellerId = new mongoose.Types.ObjectId(req.user!.id);

    const summary = await Commission.aggregate([
      {
        $match: {
          seller: sellerId,
        },
      },
      {
        $group: {
          _id: null,
          totalCommission: {
            $sum: "$commissionAmount",
          },
          totalEarnings: {
            $sum: "$sellerEarning",
          },
          totalCommissionBase: {
            $sum: "$commissionBase",
          },
          totalRecords: {
            $sum: 1,
          },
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
      message: "Your commission summary fetched successfully",
      data: summary[0] ?? {
        totalCommission: 0,
        totalEarnings: 0,
        totalCommissionBase: 0,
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
          : "Failed to fetch your commission summary",
    });
  }
};
