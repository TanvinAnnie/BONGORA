
import { Router } from "express";

import { authenticate } from "../middlewares/auth.middleware";
import { authorizeRoles } from "../middlewares/role.middleware";
import { validate } from "../middlewares/validation.middleware";

import {
  getAllAdminCouponsController,
  getAdminCouponByIdController,
  createAdminCouponController,
  updateAdminCouponController,
  deleteAdminCouponController,
} from "../controllers/adminCoupon.controller";

import {
  createCouponSchema,
  updateCouponSchema,
} from "../validations/coupon.validation";

const router = Router();

// All routes require Admin authentication
router.use(authenticate, authorizeRoles("admin"));

// Get All Coupons
router.get("/", getAllAdminCouponsController);

// Get Coupon Details
router.get("/:couponId", getAdminCouponByIdController);

// Create Coupon
router.post(
  "/",
  validate(createCouponSchema),
  createAdminCouponController
);

// Update Coupon
router.patch(
  "/:couponId",
  validate(updateCouponSchema),
  updateAdminCouponController
);

// Delete Unused Coupon
router.delete(
  "/:couponId",
  deleteAdminCouponController
);

export default router;
