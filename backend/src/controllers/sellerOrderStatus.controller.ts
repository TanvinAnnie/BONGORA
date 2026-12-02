
import type { Response } from "express";
import type { AuthRequest } from "../middlewares/auth.middleware";
import { updateSellerOrderStatus } from "../services/sellerOrderStatus.service";

export const updateSellerOrderStatusController = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const sellerId = req.user?.id;
    const sellerOrderId = req.params.sellerOrderId;

    if (!sellerId) {
      res.status(401).json({
        success: false,
        message: "Authentication required",
      });
      return;
    }

    if (
      typeof sellerOrderId !== "string" ||
      !sellerOrderId.trim()
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid seller order ID",
      });
      return;
    }

    const updatedOrder = await updateSellerOrderStatus(
      sellerId,
      sellerOrderId,
      req.body
    );

    res.status(200).json({
      success: true,
      message: "Seller order status updated successfully",
      data: updatedOrder,
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Unable to update seller order status";

    const statusCode =
      message === "Seller order not found"
        ? 404
        : message.startsWith("Invalid") ||
            message.startsWith("Cannot change order status")
          ? 400
          : 500;

    res.status(statusCode).json({
      success: false,
      message,
    });
  }
};
