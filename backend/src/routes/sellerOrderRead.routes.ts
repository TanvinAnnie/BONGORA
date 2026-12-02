
import { Router } from "express";
import { authenticate } from "../middlewares/auth.middleware";
import type { AuthRequest } from "../middlewares/auth.middleware";
import {
  getSellerOrdersController,
  getSellerOrderByIdController,
} from "../controllers/sellerOrderRead.controller";

const router = Router();

router.use(authenticate);

router.use((req: AuthRequest, res, next) => {
  if (req.user?.role !== "seller") {
    res.status(403).json({
      success: false,
      message: "Access denied. Seller access only.",
    });
    return;
  }

  next();
});

router.get("/", getSellerOrdersController);
router.get("/:sellerOrderId", getSellerOrderByIdController);

export default router;
