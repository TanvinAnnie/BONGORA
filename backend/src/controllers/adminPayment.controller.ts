
import type { Response, NextFunction } from "express";

import type { AuthRequest } from "../middlewares/auth.middleware";

import {
  getAllAdminPayments,
  getAdminPaymentById,
  verifyCodPayment,
} from "../services/adminPayment.service";

import type {
  PaymentMethod,
  PaymentStatus,
} from "../models/Payment";

// Safely Read Payment ID
const getPaymentId = (req: AuthRequest): string => {
  const paymentId = req.params.paymentId;

  if (typeof paymentId !== "string" || !paymentId.trim()) {
    throw new Error("Invalid payment ID.");
  }

  return paymentId;
};

// Get All Admin Payments
export const getAllAdminPaymentsController = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const pageValue = Number(req.query.page ?? 1);
    const limitValue = Number(req.query.limit ?? 10);

    if (
      !Number.isInteger(pageValue) ||
      pageValue < 1 ||
      !Number.isInteger(limitValue) ||
      limitValue < 1
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid pagination parameters.",
      });
    }

    const statusValue = req.query.status;
    const methodValue = req.query.paymentMethod;

    const allowedStatuses: PaymentStatus[] = [
      "pending",
      "paid",
      "failed",
      "refunded",
    ];

    const allowedMethods: PaymentMethod[] = [
      "cod",
      "simulated",
    ];

    if (
      statusValue !== undefined &&
      (typeof statusValue !== "string" ||
        !allowedStatuses.includes(statusValue as PaymentStatus))
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment status filter.",
      });
    }

    if (
      methodValue !== undefined &&
      (typeof methodValue !== "string" ||
        !allowedMethods.includes(methodValue as PaymentMethod))
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment method filter.",
      });
    }

    const result = await getAllAdminPayments({
      page: pageValue,
      limit: limitValue,
      status: statusValue as PaymentStatus | undefined,
      paymentMethod: methodValue as PaymentMethod | undefined,
    });

    res.status(200).json({
      success: true,
      message: "Payments retrieved successfully.",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

// Get Admin Payment Details
export const getAdminPaymentByIdController = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const paymentId = getPaymentId(req);

    const payment = await getAdminPaymentById(paymentId);

    res.status(200).json({
      success: true,
      message: "Payment details retrieved successfully.",
      data: payment,
    });
  } catch (error) {
    next(error);
  }
};

// Verify COD Payment
export const verifyCodPaymentController = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const paymentId = getPaymentId(req);

    const payment = await verifyCodPayment(paymentId);

    res.status(200).json({
      success: true,
      message: "COD payment verified successfully.",
      data: payment,
    });
  } catch (error) {
    next(error);
  }
};
