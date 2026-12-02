
import type { Response } from "express";
import type { AuthRequest } from "../middlewares/auth.middleware";
import {
  getCustomerOrders,
  getCustomerOrderById,
} from "../services/orderRead.service";

export const getCustomerOrdersController = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const customerId = req.user!.id;

    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 10;

    const result = await getCustomerOrders(customerId, {
      page,
      limit,
    });

    res.status(200).json({
      success: true,
      message: "Orders fetched successfully",
      data: result,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to fetch orders";

    res.status(400).json({
      success: false,
      message,
    });
  }
};

export const getCustomerOrderByIdController = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const customerId = req.user!.id;
    const orderId = req.params.orderId;

    if (typeof orderId !== "string" || !orderId.trim()) {
      res.status(400).json({
        success: false,
        message: "Invalid order ID",
      });
      return;
    }

    const result = await getCustomerOrderById(customerId, orderId);

    res.status(200).json({
      success: true,
      message: "Order details fetched successfully",
      data: result,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to fetch order details";

    const statusCode = message === "Order not found" ? 404 : 400;

    res.status(statusCode).json({
      success: false,
      message,
    });
  }
};
