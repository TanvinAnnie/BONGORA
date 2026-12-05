
import { Router } from "express";
import {
  getPublicProductsController,
  getPublicProductByIdController,
} from "../controllers/product.controller";

const router = Router();

// Public Product Listing
// GET /api/products
router.get("/", getPublicProductsController);

// Public Product Details
// GET /api/products/:productId
router.get("/:productId", getPublicProductByIdController);

export default router;
