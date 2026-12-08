
import type { Response } from "express";

import type { AuthRequest } from "../middlewares/auth.middleware";
import { getSellerDashboardSummary } from "../services/sellerDashboard.service.js";

// Get Seller Dashboard Summary
export const getSellerDashboardController = async (
  req: AuthRequest,
  res: Response,
) => {
  try {
    const sellerId = req.user!.id;

    const dashboardData = await getSellerDashboardSummary(sellerId);

    return res.status(200).json({
      success: true,
      message: "Seller dashboard data retrieved successfully.",
      data: dashboardData,
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to retrieve seller dashboard data.";

    return res.status(500).json({
      success: false,
      message,
    });
  }
};
