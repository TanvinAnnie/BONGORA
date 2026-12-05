
import { Response } from "express";
import { AuthRequest } from "../middlewares/auth.middleware";
import { createOrder } from "../services/order.service";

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
      message.includes("delivery charge")
        ? 400
        : 500;

    res.status(statusCode).json({
      success: false,
      message,
    });
  }
};
