
import { Router } from "express";
import { authenticate } from "../middlewares/auth.middleware";
import { authorizeRoles } from "../middlewares/role.middleware";
import uploadProductImage from "../middlewares/upload.middleware";

import adminPaymentRoutes from "./adminPayment.routes";
import adminCouponRoutes from "./adminCoupon.routes";
import adminReviewRoutes from "./adminReview.routes";
import adminReturnRoutes from "./adminReturn.routes";
import adminCommissionRoutes from "./adminCommission.routes";

import {
  approveSeller,
  getSellerApplicationsList,
  rejectSeller,
  getAllStoresList,
  getAdminStoreByIdController,
  suspendStoreController,
  reactivateStoreController,
  getAllAdminProductsController,
  getAdminProductByIdController,
  updateAdminProductStatusController,
  deleteAdminProductController,
  getAdminDashboardController,
  getAllUsersController,
  updateUserStatusController,
  updateUserRoleController,
  getStoreRevenueAnalyticsController,
  getStoreRevenueDetailsController,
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
  getAdminDashboardController
);

// User Management
router.get(
  "/users",
  authenticate,
  authorizeRoles("admin"),
  getAllUsersController
);

router.patch(
  "/users/:userId/status",
  authenticate,
  authorizeRoles("admin"),
  updateUserStatusController
);

router.patch(
  "/users/:userId/role",
  authenticate,
  authorizeRoles("admin"),
  updateUserRoleController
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

router.get(
  "/stores/revenue",
  authenticate,
  authorizeRoles("admin"),
  getStoreRevenueAnalyticsController
);

router.get(
  "/stores/:storeId",
  authenticate,
  authorizeRoles("admin"),
  getAdminStoreByIdController
);

router.get(
  "/stores/:storeId/revenue",
  authenticate,
  authorizeRoles("admin"),
  getStoreRevenueDetailsController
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
  uploadProductImage,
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
  uploadProductImage,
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
router.use("/payments", adminPaymentRoutes);

// Coupon Management
router.use("/coupons", adminCouponRoutes);

// Review Management
router.use("/reviews", adminReviewRoutes);

// Return Management
router.use("/returns", adminReturnRoutes);

// Commission Management
router.use("/commissions", adminCommissionRoutes);

export default router;
