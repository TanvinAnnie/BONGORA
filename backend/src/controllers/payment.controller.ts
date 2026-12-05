
import type { Response, NextFunction } from "express";

import type { AuthRequest } from "../middlewares/auth.middleware";
import {
  getMyPayments,
  getMyPaymentById,
  retryPayment,
  simulatePayment,
  type SimulatedPaymentOutcome,
} from "../services/payment.service";

// Safely Read Route Parameter
const getPaymentId = (req: AuthRequest): string => {
  const paymentId = req.params.paymentId;

  if (typeof paymentId !== "string" || !paymentId.trim()) {
    throw new Error("Invalid payment ID.");
  }

  return paymentId;
};

// Get Customer Payment History
export const getMyPaymentsController = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const payments = await getMyPayments(req.user!.id);

    res.status(200).json({
      success: true,
      message: "Payment history retrieved successfully.",
      data: payments,
    });
  } catch (error) {
    next(error);
  }
};

// Get Customer Payment Details
export const getMyPaymentByIdController = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const paymentId = getPaymentId(req);

    const payment = await getMyPaymentById(
      req.user!.id,
      paymentId
    );

    res.status(200).json({
      success: true,
      message: "Payment details retrieved successfully.",
      data: payment,
    });
  } catch (error) {
    next(error);
  }
};

// Retry Failed Payment
export const retryPaymentController = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const orderId = req.params.orderId;

    if (typeof orderId !== "string" || !orderId.trim()) {
      throw new Error("Invalid order ID.");
    }

    const payment = await retryPayment(
      req.user!.id,
      orderId
    );

    res.status(201).json({
      success: true,
      message: "New payment attempt created successfully.",
      data: payment,
    });
  } catch (error) {
    next(error);
  }
};

// Process Simulated Payment
export const simulatePaymentController = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const paymentId = getPaymentId(req);

    const outcome = req.body.outcome as SimulatedPaymentOutcome;

    const payment = await simulatePayment(
      req.user!.id,
      paymentId,
      outcome
    );

    res.status(200).json({
      success: true,
      message: "Simulated payment processed successfully.",
      data: payment,
    });
  } catch (error) {
    next(error);
  }
};
