
import { Router } from "express";

import {
  authenticate,
  type AuthRequest,
} from "../middlewares/auth.middleware";

import { validate } from "../middlewares/validation.middleware";

import {
  createReturnSchema,
} from "../validations/return.validation";

import {
  createReturn,
  getMyReturns,
  getMyReturnById,
} from "../controllers/return.controller";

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

// Submit a Return Request
router.post(
  "/",
  authenticate,
  customerOnly,
  validate(createReturnSchema),
  createReturn,
);

// Get Customer Return Requests
router.get(
  "/",
  authenticate,
  customerOnly,
  getMyReturns,
);

// Get Customer Return Details
router.get(
  "/:returnId",
  authenticate,
  customerOnly,
  getMyReturnById,
);

export default router;
