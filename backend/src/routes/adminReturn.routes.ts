
import { Router } from "express";

import { authenticate } from "../middlewares/auth.middleware";
import { authorizeRoles } from "../middlewares/role.middleware";
import { validate } from "../middlewares/validation.middleware";

import {
  getAllReturns,
  getReturnById,
  updateReturnStatus,
} from "../controllers/adminReturn.controller";

import {
  adminReviewReturnSchema,
} from "../validations/return.validation";

const router = Router();

// All routes require Admin authentication
router.use(authenticate, authorizeRoles("admin"));

// Get All Return Requests
router.get(
  "/",
  getAllReturns,
);

// Get Return Request Details
router.get(
  "/:returnId",
  getReturnById,
);

// Mark Return as Received or Refunded
router.patch(
  "/:returnId/status",
  validate(adminReviewReturnSchema),
  updateReturnStatus,
);

export default router;
