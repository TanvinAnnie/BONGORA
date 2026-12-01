
import { Router } from "express";

import {
  authenticate,
  AuthRequest,
} from "../middlewares/auth.middleware";

import { validate } from "../middlewares/validation.middleware";

import { checkoutSchema } from "../validations/checkout.validation";

import {
  validateCheckoutController,
} from "../controllers/checkout.controller";

const router = Router();

// Customer Authentication and Authorization
router.use(authenticate, (req: AuthRequest, res, next) => {
  if (req.user?.role !== "customer") {
    res.status(403).json({
      success: false,
      message: "Only customers can proceed to checkout",
    });
    return;
  }

  next();
});

// Validate Checkout
router.post(
  "/validate",
  validate(checkoutSchema),
  validateCheckoutController
);

export default router;
