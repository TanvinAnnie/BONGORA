
import { Router } from "express";

import { authenticate } from "../middlewares/auth.middleware";
import { authorizeRoles } from "../middlewares/role.middleware";
import { validate } from "../middlewares/validation.middleware";

import { checkoutSchema } from "../validations/checkout.validation";
import {
  createOrderController,
  cancelOrderController,
} from "../controllers/order.controller";

const router = Router();

// Customer Order Creation
router.post(
  "/",
  authenticate,
  authorizeRoles("customer"),
  validate(checkoutSchema),
  createOrderController
);

// Customer Order Cancellation
router.patch(
  "/:orderId/cancel",
  authenticate,
  authorizeRoles("customer"),
  cancelOrderController
);

export default router;
