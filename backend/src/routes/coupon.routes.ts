
import { Router } from "express";

import { authenticate } from "../middlewares/auth.middleware";
import type { AuthRequest } from "../middlewares/auth.middleware";
import { validate } from "../middlewares/validation.middleware";

import {
  validateCustomerCouponController,
} from "../controllers/coupon.controller";

import {
  validateCouponSchema,
} from "../validations/coupon.validation";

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

// Validate Customer Coupon
router.post(
  "/validate",
  validate(validateCouponSchema),
  validateCustomerCouponController
);

export default router;
