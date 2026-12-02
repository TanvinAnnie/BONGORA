
import { Router } from "express";

import { authenticate } from "../middlewares/auth.middleware";
import type { AuthRequest } from "../middlewares/auth.middleware";
import { validate } from "../middlewares/validation.middleware";

import {
  getMyPaymentsController,
  getMyPaymentByIdController,
  retryPaymentController,
  simulatePaymentController,
} from "../controllers/payment.controller";

import { simulatePaymentSchema } from "../validations/payment.validation";

import type { Response, NextFunction } from "express";

const router = Router();

// Customer-only Authorization
const customerOnly = (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  if (!req.user || req.user.role !== "customer") {
    return res.status(403).json({
      success: false,
      message: "Access denied. Customer permission required.",
    });
  }

  next();
};

// Apply Authentication and Authorization
router.use(authenticate, customerOnly);

// Get Customer Payment History
router.get("/", getMyPaymentsController);

// Get Specific Payment Details
router.get("/:paymentId", getMyPaymentByIdController);

// Retry Failed Payment
router.post(
  "/orders/:orderId/retry",
  retryPaymentController
);

// Process Simulated Payment
router.post(
  "/:paymentId/simulate",
  validate(simulatePaymentSchema),
  simulatePaymentController
);

export default router;
