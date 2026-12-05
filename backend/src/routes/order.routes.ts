
import { Router } from "express";

import { authenticate } from "../middlewares/auth.middleware";
import { authorizeRoles } from "../middlewares/role.middleware";
import { validate } from "../middlewares/validation.middleware";

import { checkoutSchema } from "../validations/checkout.validation";
import { createOrderController } from "../controllers/order.controller";

const router = Router();

// Customer Order Creation
router.post(
  "/",
  authenticate,
  authorizeRoles("customer"),
  validate(checkoutSchema),
  createOrderController
);

export default router;
