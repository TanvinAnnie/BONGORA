
import { Router } from "express";

import { authenticate } from "../middlewares/auth.middleware";
import { authorizeRoles } from "../middlewares/role.middleware";

import {
  getAllAdminPaymentsController,
  getAdminPaymentByIdController,
  verifyCodPaymentController,
} from "../controllers/adminPayment.controller";

const router = Router();

// All routes require Admin authentication
router.use(authenticate, authorizeRoles("admin"));

// Get All Payments
router.get("/", getAllAdminPaymentsController);

// Get Payment Details
router.get("/:paymentId", getAdminPaymentByIdController);

// Verify COD Payment Collection
router.patch(
  "/:paymentId/verify-cod",
  verifyCodPaymentController
);

export default router;
