
import { Router } from "express";
import {
  getPublicProductsController,
  getPublicProductByIdController,
  getPublicProductReviewsController,
} from "../controllers/product.controller";
const router = Router();

// Public Product Listing
// GET /api/products
router.get("/", getPublicProductsController);

// Public Product Reviews
// GET /api/products/:productId/reviews
router.get("/:productId/reviews", getPublicProductReviewsController);

// Public Product Details
// GET /api/products/:productId
router.get("/:productId", getPublicProductByIdController);

export default router;
