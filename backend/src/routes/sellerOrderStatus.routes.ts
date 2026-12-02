
import { Router } from "express";
import { authenticate, type AuthRequest } from "../middlewares/auth.middleware";
import { validate } from "../middlewares/validation.middleware";
import { sellerOrderStatusSchema } from "../validations/sellerOrder.validation";
import { updateSellerOrderStatusController } from "../controllers/sellerOrderStatus.controller";

const router = Router();

router.patch(
  "/:sellerOrderId/status",
  authenticate,
  (req: AuthRequest, res, next) => {
    if (req.user?.role !== "seller") {
      res.status(403).json({
        success: false,
        message: "Access denied. Seller access only.",
      });
      return;
    }

    next();
  },
  validate(sellerOrderStatusSchema),
  updateSellerOrderStatusController
);

export default router;
