
import { Router } from "express";

import { authenticate } from "../middlewares/auth.middleware";
import { authorizeRoles } from "../middlewares/role.middleware";
import { validate } from "../middlewares/validation.middleware";

import {
  getAllAdminReviewsController,
  getAdminReviewByIdController,
  moderateAdminReviewController,
} from "../controllers/adminReview.controller";

import {
  moderateReviewSchema,
} from "../validations/review.validation";

const router = Router();

// All routes require Admin authentication
router.use(authenticate, authorizeRoles("admin"));

// Get All Reviews
router.get(
  "/",
  getAllAdminReviewsController,
);

// Get Review Details
router.get(
  "/:reviewId",
  getAdminReviewByIdController,
);

// Approve or Reject Review
router.patch(
  "/:reviewId/moderate",
  validate(moderateReviewSchema),
  moderateAdminReviewController,
);

export default router;
