
import { Router } from "express";

import {
  authenticate,
  type AuthRequest,
} from "../middlewares/auth.middleware";

import { validate } from "../middlewares/validation.middleware";

import {
  createReviewSchema,
} from "../validations/review.validation";

import {
  createCustomerReviewController,
  getCustomerReviewsController,
  getCustomerReviewByIdController,
} from "../controllers/review.controller";

const router = Router();

// Customer role protection
const customerOnly = (
  req: AuthRequest,
  res: import("express").Response,
  next: import("express").NextFunction,
) => {
  if (req.user?.role !== "customer") {
    res.status(403).json({
      success: false,
      message: "Access denied. Customer access only.",
    });
    return;
  }

  next();
};

// Submit a Review
router.post(
  "/",
  authenticate,
  customerOnly,
  validate(createReviewSchema),
  createCustomerReviewController,
);

// Get Customer Reviews
router.get(
  "/",
  authenticate,
  customerOnly,
  getCustomerReviewsController,
);

// Get Customer Review Details
router.get(
  "/:reviewId",
  authenticate,
  customerOnly,
  getCustomerReviewByIdController,
);

export default router;
