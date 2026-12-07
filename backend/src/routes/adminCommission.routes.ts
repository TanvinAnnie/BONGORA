
import { Router } from "express";

import { authenticate } from "../middlewares/auth.middleware";
import { authorizeRoles } from "../middlewares/role.middleware";

import {
  getAllCommissionsController,
  getAdminCommissionSummaryController,
  getCommissionSettingsController,
  updateCommissionSettingsController,
} from "../controllers/adminCommission.controller";

const router = Router();

// All routes require Admin authentication.
router.use(authenticate);
router.use(authorizeRoles("admin"));

// Get all commissions with pagination and filters.
router.get("/", getAllCommissionsController);

// Get platform commission summary.
router.get("/summary", getAdminCommissionSummaryController);

// Get global commission settings.
router.get("/settings", getCommissionSettingsController);

// Update global commission rate.
router.patch("/settings", updateCommissionSettingsController);

export default router;
