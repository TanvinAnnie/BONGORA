
import { Router } from "express";

import {
  getCartController,
  addToCartController,
  updateCartItemController,
  removeCartItemController,
  clearCartController,
} from "../controllers/cart.controller";

import { authenticate } from "../middlewares/auth.middleware";
import { authorizeRoles } from "../middlewares/role.middleware";
import { validate } from "../middlewares/validation.middleware";

import {
  addToCartSchema,
} from "../validations/cart.validation";

const router = Router();

// All cart routes require customer authentication.
router.use(authenticate, authorizeRoles("customer"));

// Get customer cart
router.get("/", getCartController);

// Add item to cart
router.post(
  "/items",
  validate(addToCartSchema),
  addToCartController
);

// Update cart item quantity
router.patch(
  "/items/:variantId",
  updateCartItemController
);

// Remove item from cart
router.delete(
  "/items/:variantId",
  removeCartItemController
);

// Clear entire cart
router.delete("/", clearCartController);

export default router;
