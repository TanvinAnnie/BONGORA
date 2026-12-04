
import { Router } from "express";

import {
  authenticate,
  type AuthRequest,
} from "../middlewares/auth.middleware";

import { validate } from "../middlewares/validation.middleware";

import {
  sellerReviewReturnSchema,
} from "../validations/return.validation";

import {
  getMySellerReturns,
  getMySellerReturnById,
  reviewSellerReturnController,
} from "../controllers/sellerReturn.controller";

const router = Router();

// Seller role protection
const sellerOnly = (
  req: AuthRequest,
  res: import("express").Response,
  next: import("express").NextFunction,
) => {
  if (req.user?.role !== "seller") {
    res.status(403).json({
      success: false,
      message: "Access denied. Seller access only.",
    });
    return;
  }

  next();
};

// Get Seller Return Requests
router.get(
  "/",
  authenticate,
  sellerOnly,
  getMySellerReturns,
);

// Get Seller Return Request Details
router.get(
  "/:returnId",
  authenticate,
  sellerOnly,
  getMySellerReturnById,
);

// Approve or Reject Return Request
router.patch(
  "/:returnId/review",
  authenticate,
  sellerOnly,
  validate(sellerReviewReturnSchema),
  reviewSellerReturnController,
);

export default router;
