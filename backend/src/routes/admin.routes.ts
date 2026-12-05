
import { Router } from "express";
import { authenticate } from "../middlewares/auth.middleware";
import { authorizeRoles } from "../middlewares/role.middleware";

import adminPaymentRoutes from "./adminPayment.routes";
import adminCouponRoutes from "./adminCoupon.routes";
import adminReviewRoutes from "./adminReview.routes";
import adminReturnRoutes from "./adminReturn.routes";

import {
  approveSeller,
  getSellerApplicationsList,
  rejectSeller,
  getAllStoresList,
  suspendStoreController,
  reactivateStoreController,
  getAllAdminProductsController,
  getAdminProductByIdController,
  updateAdminProductStatusController,
  deleteAdminProductController,
} from "../controllers/admin.controller";

import {
  createCategoryController,
  getAllCategoriesController,
  updateCategoryController,
  deleteCategoryController,
} from "../controllers/category.controller";

const router = Router();

// Admin Dashboard
router.get(
  "/dashboard",
  authenticate,
  authorizeRoles("admin"),
  (_req, res) => {
    res.status(200).json({
      success: true,
      message: "Welcome to BONGORA Admin Dashboard!",
      data: {
        role: "admin",
        access: "granted",
      },
    });
  }
);

// Seller Application Management

router.patch(
  "/seller-applications/:applicationId/approve",
  authenticate,
  authorizeRoles("admin"),
  approveSeller
);

router.get(
  "/seller-applications",
  authenticate,
  authorizeRoles("admin"),
  getSellerApplicationsList
);

router.patch(
  "/seller-applications/:applicationId/reject",
  authenticate,
  authorizeRoles("admin"),
  rejectSeller
);

// Store Management

router.get(
  "/stores",
  authenticate,
  authorizeRoles("admin"),
  getAllStoresList
);

router.patch(
  "/stores/:storeId/suspend",
  authenticate,
  authorizeRoles("admin"),
  suspendStoreController
);

router.patch(
  "/stores/:storeId/reactivate",
  authenticate,
  authorizeRoles("admin"),
  reactivateStoreController
);

// Category Management

router.post(
  "/categories",
  authenticate,
  authorizeRoles("admin"),
  createCategoryController
);

router.get(
  "/categories",
  authenticate,
  authorizeRoles("admin"),
  getAllCategoriesController
);

router.patch(
  "/categories/:categoryId",
  authenticate,
  authorizeRoles("admin"),
  updateCategoryController
);

router.delete(
  "/categories/:categoryId",
  authenticate,
  authorizeRoles("admin"),
  deleteCategoryController
);

// Product Management

router.get(
  "/products",
  authenticate,
  authorizeRoles("admin"),
  getAllAdminProductsController
);

router.get(
  "/products/:productId",
  authenticate,
  authorizeRoles("admin"),
  getAdminProductByIdController
);

router.patch(
  "/products/:productId/status",
  authenticate,
  authorizeRoles("admin"),
  updateAdminProductStatusController
);

router.delete(
  "/products/:productId",
  authenticate,
  authorizeRoles("admin"),
  deleteAdminProductController
);

// Payment Management

router.use(
  "/payments",
  adminPaymentRoutes
);

// Coupon Management

router.use(
  "/coupons",
  adminCouponRoutes
);

// Review Management

router.use(
  "/reviews",
  adminReviewRoutes
);

// Return Management

router.use(
  "/returns",
  adminReturnRoutes
);

export default router;
