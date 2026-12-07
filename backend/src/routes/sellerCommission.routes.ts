
import { Router } from "express";

import { authenticate } from "../middlewares/auth.middleware";
import { authorizeRoles } from "../middlewares/role.middleware";

import {
  getMyCommissionsController,
  getMyCommissionSummaryController,
} from "../controllers/sellerCommission.controller";

const router = Router();

// All routes require Seller authentication.
router.use(authenticate);
router.use(authorizeRoles("seller"));

// Get authenticated seller's commission history.
router.get("/", getMyCommissionsController);

// Get authenticated seller's commission summary.
router.get("/summary", getMyCommissionSummaryController);

export default router;
