
import { Router } from "express";
import type { AuthRequest } from "../middlewares/auth.middleware";
import { authenticate } from "../middlewares/auth.middleware";
import {
  getCustomerOrdersController,
  getCustomerOrderByIdController,
} from "../controllers/orderRead.controller";

const router = Router();

router.use(authenticate);

router.use((req: AuthRequest, res, next) => {
  if (req.user?.role !== "customer") {
    res.status(403).json({
      success: false,
      message: "Access denied. Customer access only.",
    });
    return;
  }

  next();
});

router.get("/", getCustomerOrdersController);
router.get("/:orderId", getCustomerOrderByIdController);

export default router;
