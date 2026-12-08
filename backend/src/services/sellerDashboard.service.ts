
import mongoose from "mongoose";

import SellerOrder from "../models/SellerOrder";

// Get Seller Dashboard Summary
export const getSellerDashboardSummary = async (
  sellerId: string,
) => {
  if (!mongoose.Types.ObjectId.isValid(sellerId)) {
    throw new Error("Invalid seller ID.");
  }

  const sellerObjectId = new mongoose.Types.ObjectId(sellerId);

  // 1. Calculate Order Statistics
  const summaryResult = await SellerOrder.aggregate([
    {
      $match: {
        seller: sellerObjectId,
      },
    },
    {
      $group: {
        _id: null,

        totalOrders: {
          $sum: 1,
        },

        pendingOrders: {
          $sum: {
            $cond: [{ $eq: ["$status", "pending"] }, 1, 0],
          },
        },

        confirmedOrders: {
          $sum: {
            $cond: [{ $eq: ["$status", "confirmed"] }, 1, 0],
          },
        },

        processingOrders: {
          $sum: {
            $cond: [{ $eq: ["$status", "processing"] }, 1, 0],
          },
        },

        shippedOrders: {
          $sum: {
            $cond: [{ $eq: ["$status", "shipped"] }, 1, 0],
          },
        },

        deliveredOrders: {
          $sum: {
            $cond: [{ $eq: ["$status", "delivered"] }, 1, 0],
          },
        },

        cancelledOrders: {
          $sum: {
            $cond: [{ $eq: ["$status", "cancelled"] }, 1, 0],
          },
        },

        returnedOrders: {
          $sum: {
            $cond: [{ $eq: ["$status", "returned"] }, 1, 0],
          },
        },

        deliveredSales: {
          $sum: {
            $cond: [
              { $eq: ["$status", "delivered"] },
              "$totalAmount",
              0,
            ],
          },
        },
      },
    },
  ]);

  // 2. Get Recent Orders
  const recentOrders = await SellerOrder.find({
    seller: sellerObjectId,
  })
    .populate("order", "orderNumber createdAt")
    .populate("store", "storeName")
    .sort({ createdAt: -1 })
    .limit(5)
    .lean();

  // 3. Return Dashboard Data
  const summary = summaryResult[0] ?? {
    totalOrders: 0,
    pendingOrders: 0,
    confirmedOrders: 0,
    processingOrders: 0,
    shippedOrders: 0,
    deliveredOrders: 0,
    cancelledOrders: 0,
    returnedOrders: 0,
    deliveredSales: 0,
  };

  return {
    summary,
    recentOrders,
  };
};
