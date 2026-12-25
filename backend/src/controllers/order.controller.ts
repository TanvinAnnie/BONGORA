
import { Response } from "express";
import { AuthRequest } from "../middlewares/auth.middleware";
import {
  createOrder,
  cancelCustomerOrder,
} from "../services/order.service";

export const createOrderController = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const result = await createOrder(
      req.user!.id,
      req.body
    );

    res.status(201).json({
      success: true,
      message: "Order placed successfully",
      data: result,
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to create order";

    const statusCode =
      message === "Invalid customer ID." ||
      message.includes("Invalid") ||
      message.includes("not found") ||
      message.includes("unavailable") ||
      message.includes("Insufficient stock") ||
      message.includes("empty") ||
      message.includes("quantity") ||
      message.includes("price") ||
      message.includes("delivery charge") ||
      message.includes("selected store") ||
      message.includes("single store")
        ? 400
        : 500;

    res.status(statusCode).json({
      success: false,
      message,
    });
  }
};

export const cancelOrderController = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const orderId = req.params.orderId;

    if (typeof orderId !== "string") {
      res.status(400).json({
        success: false,
        message: "Invalid order ID",
      });
      return;
    }

    const note =
      typeof req.body?.note === "string" ? req.body.note : undefined;

    const order = await cancelCustomerOrder(req.user!.id, orderId, note);

    res.status(200).json({
      success: true,
      message: "Order cancelled successfully",
      data: order,
    });
  } catch (error) {
    const statusCode =
      typeof error === "object" &&
      error !== null &&
      "statusCode" in error &&
      typeof (error as { statusCode?: unknown }).statusCode === "number"
        ? (error as { statusCode: number }).statusCode
        : 500;

    const message =
      error instanceof Error ? error.message : "Failed to cancel order";

    res.status(statusCode).json({
      success: false,
      message,
    });
  }
};
