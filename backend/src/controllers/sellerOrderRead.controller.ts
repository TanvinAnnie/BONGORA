
import type { Response } from "express";
import type { AuthRequest } from "../middlewares/auth.middleware";
import {
  getSellerOrders,
  getSellerOrderById,
} from "../services/sellerOrderRead.service";

export const getSellerOrdersController = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const sellerId = req.user!.id;

    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 10;

    const result = await getSellerOrders(sellerId, {
      page,
      limit,
    });

    res.status(200).json({
      success: true,
      message: "Seller orders fetched successfully",
      data: result,
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to fetch seller orders";

    res.status(400).json({
      success: false,
      message,
    });
  }
};

export const getSellerOrderByIdController = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const sellerId = req.user!.id;
    const sellerOrderId = req.params.sellerOrderId;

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

    const result = await getSellerOrderById(
      sellerId,
      sellerOrderId,
    );

    res.status(200).json({
      success: true,
      message: "Seller order details fetched successfully",
      data: result,
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to fetch seller order details";

    const statusCode =
      message === "Seller order not found" ? 404 : 400;

    res.status(statusCode).json({
      success: false,
      message,
    });
  }
};
