
import { Router } from "express";

import {
  getWishlistController,
  addToWishlistController,
  removeFromWishlistController,
} from "../controllers/wishlist.controller";

import { authenticate } from "../middlewares/auth.middleware";
import { authorizeRoles } from "../middlewares/role.middleware";

const router = Router();

// All Wishlist Routes require Customer Authentication
router.use(authenticate);
router.use(authorizeRoles("customer"));

// Get Customer Wishlist
router.get("/", getWishlistController);

// Add Product to Wishlist
router.post("/", addToWishlistController);

// Remove Product from Wishlist
router.delete("/:productId", removeFromWishlistController);

export default router;
