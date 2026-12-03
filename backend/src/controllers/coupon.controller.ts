
import type { Response, NextFunction } from "express";

import type { AuthRequest } from "../middlewares/auth.middleware";

import {
  validateCustomerCoupon,
} from "../services/coupon.service";

// Validate Customer Coupon
export const validateCustomerCouponController = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const customerId = req.user?.id;

    if (!customerId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    const couponCode = req.body.code;

    if (
      typeof couponCode !== "string" ||
      !couponCode.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid coupon code.",
      });
    }

    const result = await validateCustomerCoupon(
      customerId,
      couponCode
    );

    res.status(200).json({
      success: true,
      message: "Coupon validated successfully.",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};
