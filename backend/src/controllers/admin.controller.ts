
import { Response } from "express";
import { AuthRequest } from "../middlewares/auth.middleware";
import {
  approveSellerApplication,
  getSellerApplications,
  rejectSellerApplication,
  suspendStore,
  reactivateStore,
  getAllStores,
  getStoreByIdForAdmin,
  getAllAdminProducts,
  getAdminProductById,
  updateAdminProductStatus,
  deleteAdminProduct,
  getAdminDashboardSummary,
  getAllUsers,
  updateUserStatus,
  updateUserRole,
  getStoreRevenueAnalytics,
  getStoreRevenueDetails,
} from "../services/admin.service";
import { SellerApplicationStatus } from "../models/SellerApplication";
import { StoreStatus } from "../models/Store";
import { ProductStatus } from "../models/Product";
import { UserRole } from "../models/User";

// Approve Seller Application
export const approveSeller = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const applicationId = req.params.applicationId;

    if (typeof applicationId !== "string") {
      res.status(400).json({
        success: false,
        message: "Invalid application ID",
      });
      return;
    }

    const result = await approveSellerApplication(
      applicationId,
      req.user!.id
    );

    res.status(200).json({
      success: true,
      message: "Seller application approved successfully",
      data: result,
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to approve seller application";

    const statusCode =
      message === "Pending seller application not found" ||
      message === "Applicant user not found"
        ? 404
        : message === "Invalid application or admin ID" ||
          message === "Applicant account is not eligible for approval" ||
          message === "Applicant already has a store"
        ? 409
        : 500;

    res.status(statusCode).json({
      success: false,
      message,
    });
  }
};

// Get Seller Applications
export const getSellerApplicationsList = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const status = req.query.status;
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 10;

    const allowedStatuses: SellerApplicationStatus[] = [
      "pending",
      "approved",
      "rejected",
    ];

    if (
      status !== undefined &&
      (typeof status !== "string" ||
        !allowedStatuses.includes(status as SellerApplicationStatus))
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid application status",
      });
      return;
    }

    if (
      !Number.isInteger(page) ||
      !Number.isInteger(limit) ||
      page < 1 ||
      limit < 1 ||
      limit > 100
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid pagination values",
      });
      return;
    }

    const result = await getSellerApplications(
      status as SellerApplicationStatus | undefined,
      page,
      limit
    );

    res.status(200).json({
      success: true,
      message: "Seller applications fetched successfully",
      data: result,
    });
  } catch {
    res.status(500).json({
      success: false,
      message: "Failed to fetch seller applications",
    });
  }
};

// Reject Seller Application
export const rejectSeller = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const applicationId = req.params.applicationId;

    if (typeof applicationId !== "string") {
      res.status(400).json({
        success: false,
        message: "Invalid application ID",
      });
      return;
    }

    const { rejectionReason } = req.body;

    if (
      typeof rejectionReason !== "string" ||
      rejectionReason.trim().length < 5 ||
      rejectionReason.trim().length > 500
    ) {
      res.status(400).json({
        success: false,
        message: "Rejection reason must be between 5 and 500 characters",
      });
      return;
    }

    const result = await rejectSellerApplication(
      applicationId,
      req.user!.id,
      rejectionReason
    );

    res.status(200).json({
      success: true,
      message: "Seller application rejected successfully",
      data: result,
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to reject seller application";

    const statusCode =
      message === "Pending seller application not found"
        ? 404
        : message === "Invalid application or admin ID" ||
          message === "Rejection reason is required"
        ? 400
        : 500;

    res.status(statusCode).json({
      success: false,
      message,
    });
  }
};

// Get All Stores for Admin
export const getAllStoresList = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const status = req.query.status;
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 10;

    const allowedStatuses: StoreStatus[] = [
      "active",
      "suspended",
    ];

    if (
      status !== undefined &&
      (typeof status !== "string" ||
        !allowedStatuses.includes(status as StoreStatus))
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid store status",
      });
      return;
    }

    if (
      !Number.isInteger(page) ||
      !Number.isInteger(limit) ||
      page < 1 ||
      limit < 1 ||
      limit > 100
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid pagination values",
      });
      return;
    }

    const result = await getAllStores(
      status as StoreStatus | undefined,
      page,
      limit
    );

    res.status(200).json({
      success: true,
      message: "Stores fetched successfully",
      data: result,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Failed to fetch stores",
    });
  }
};

// Get Store Details for Admin
export const getAdminStoreByIdController = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const storeId = req.params.storeId;

    if (typeof storeId !== "string") {
      res.status(400).json({
        success: false,
        message: "Invalid store ID",
      });
      return;
    }

    const result = await getStoreByIdForAdmin(storeId);

    res.status(200).json({
      success: true,
      message: "Store details fetched successfully",
      data: result,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to fetch store details";

    const statusCode =
      message === "Invalid store ID"
        ? 400
        : message === "Store not found"
        ? 404
        : 500;

    res.status(statusCode).json({
      success: false,
      message,
    });
  }
};

// Suspend Store
export const suspendStoreController = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const storeId = req.params.storeId;

    if (typeof storeId !== "string") {
      res.status(400).json({
        success: false,
        message: "Invalid store ID",
      });
      return;
    }

    const result = await suspendStore(storeId);

    res.status(200).json({
      success: true,
      message: "Store suspended successfully",
      data: result,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to suspend store";

    const statusCode =
      message === "Invalid store ID"
        ? 400
        : message === "Store not found"
        ? 404
        : message === "Store is already suspended"
        ? 409
        : 500;

    res.status(statusCode).json({
      success: false,
      message,
    });
  }
};

// Reactivate Store
export const reactivateStoreController = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const storeId = req.params.storeId;

    if (typeof storeId !== "string") {
      res.status(400).json({
        success: false,
        message: "Invalid store ID",
      });
      return;
    }

    const result = await reactivateStore(storeId);

    res.status(200).json({
      success: true,
      message: "Store reactivated successfully",
      data: result,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to reactivate store";

    const statusCode =
      message === "Invalid store ID"
        ? 400
        : message === "Store not found"
        ? 404
        : message === "Store is already active"
        ? 409
        : 500;

    res.status(statusCode).json({
      success: false,
      message,
    });
  }
};

// Admin: Get All Products
export const getAllAdminProductsController = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 10;
    const { search, categoryId, storeId, status } = req.query;

    if (
      !Number.isInteger(page) ||
      !Number.isInteger(limit) ||
      page < 1 ||
      limit < 1 ||
      limit > 100
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid pagination values",
      });
      return;
    }

    if (
      search !== undefined &&
      typeof search !== "string"
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid search value",
      });
      return;
    }

    if (
      categoryId !== undefined &&
      typeof categoryId !== "string"
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid category ID",
      });
      return;
    }

    if (
      storeId !== undefined &&
      typeof storeId !== "string"
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid store ID",
      });
      return;
    }

    const allowedStatuses: ProductStatus[] = [
      "draft",
      "published",
    ];

    if (
      status !== undefined &&
      (typeof status !== "string" ||
        !allowedStatuses.includes(status as ProductStatus))
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid product status",
      });
      return;
    }

    const result = await getAllAdminProducts(
      page,
      limit,
      search as string | undefined,
      categoryId as string | undefined,
      storeId as string | undefined,
      status as ProductStatus | undefined
    );

    res.status(200).json({
      success: true,
      message: "Products fetched successfully",
      data: result,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to fetch products";

    const statusCode =
      message === "Invalid category ID" ||
      message === "Invalid store ID"
        ? 400
        : 500;

    res.status(statusCode).json({
      success: false,
      message,
    });
  }
};

// Admin: Get Product Details
export const getAdminProductByIdController = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const productId = req.params.productId;

    if (typeof productId !== "string") {
      res.status(400).json({
        success: false,
        message: "Invalid product ID",
      });
      return;
    }

    const result = await getAdminProductById(productId);

    res.status(200).json({
      success: true,
      message: "Product details fetched successfully",
      data: result,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to fetch product";

    const statusCode =
      message === "Invalid product ID"
        ? 400
        : message === "Product not found"
        ? 404
        : 500;

    res.status(statusCode).json({
      success: false,
      message,
    });
  }
};

// Admin: Update Product Status
export const updateAdminProductStatusController = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const productId = req.params.productId;
    const { status } = req.body;

    if (typeof productId !== "string") {
      res.status(400).json({
        success: false,
        message: "Invalid product ID",
      });
      return;
    }

    if (
      status !== "draft" &&
      status !== "published"
    ) {
      res.status(400).json({
        success: false,
        message: "Status must be draft or published",
      });
      return;
    }

    const product = await updateAdminProductStatus(
      productId,
      status
    );

    res.status(200).json({
      success: true,
      message: `Product ${status === "published" ? "published" : "unpublished"} successfully`,
      data: product,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to update product status";

    const statusCode =
      message === "Invalid product ID"
        ? 400
        : message === "Product not found" ||
          message === "Store not found" ||
          message === "Product category is inactive"
        ? 404
        : message === "Add at least one product variant before publishing" ||
          message === "Cannot publish a product from a suspended store"
        ? 409
        : 500;

    res.status(statusCode).json({
      success: false,
      message,
    });
  }
};

// Admin: Delete Product
export const deleteAdminProductController = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const productId = req.params.productId;

    if (typeof productId !== "string") {
      res.status(400).json({
        success: false,
        message: "Invalid product ID",
      });
      return;
    }

    const result = await deleteAdminProduct(productId);

    res.status(200).json({
      success: true,
      message: "Product deleted successfully",
      data: result,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to delete product";

    const statusCode =
      message === "Invalid product ID"
        ? 400
        : message === "Product not found"
        ? 404
        : 500;

    res.status(statusCode).json({
      success: false,
      message,
    });
  }
};

// Admin: Dashboard Analytics
export const getAdminDashboardController = async (
  _req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const summary = await getAdminDashboardSummary();

    res.status(200).json({
      success: true,
      message: "Admin dashboard summary fetched successfully",
      data: summary,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Failed to fetch admin dashboard summary",
    });
  }
};

// Admin: Get All Users
export const getAllUsersController = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 10;
    const { search, role, isActive } = req.query;

    if (
      !Number.isInteger(page) ||
      !Number.isInteger(limit) ||
      page < 1 ||
      limit < 1 ||
      limit > 100
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid pagination values",
      });
      return;
    }

    if (search !== undefined && typeof search !== "string") {
      res.status(400).json({
        success: false,
        message: "Invalid search value",
      });
      return;
    }

    const allowedRoles: UserRole[] = ["customer", "seller", "admin"];

    if (
      role !== undefined &&
      (typeof role !== "string" || !allowedRoles.includes(role as UserRole))
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid user role",
      });
      return;
    }

    let parsedIsActive: boolean | undefined;
    if (isActive !== undefined) {
      if (isActive === "true") {
        parsedIsActive = true;
      } else if (isActive === "false") {
        parsedIsActive = false;
      } else {
        res.status(400).json({
          success: false,
          message: "Invalid isActive value",
        });
        return;
      }
    }

    const result = await getAllUsers(
      page,
      limit,
      search as string | undefined,
      role as UserRole | undefined,
      parsedIsActive
    );

    res.status(200).json({
      success: true,
      message: "Users fetched successfully",
      data: result,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message:
        error instanceof Error ? error.message : "Failed to fetch users",
    });
  }
};

// Admin: Update User Active Status
export const updateUserStatusController = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.params.userId;
    const { isActive } = req.body;

    if (typeof userId !== "string") {
      res.status(400).json({
        success: false,
        message: "Invalid user ID",
      });
      return;
    }

    if (typeof isActive !== "boolean") {
      res.status(400).json({
        success: false,
        message: "isActive must be a boolean",
      });
      return;
    }

    const user = await updateUserStatus(userId, req.user!.id, isActive);

    res.status(200).json({
      success: true,
      message: `User ${isActive ? "activated" : "deactivated"} successfully`,
      data: user,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to update user status";

    const statusCode =
      message === "Invalid user ID"
        ? 400
        : message === "You cannot change your own active status"
        ? 403
        : message === "User not found"
        ? 404
        : 500;

    res.status(statusCode).json({
      success: false,
      message,
    });
  }
};

// Admin: Update User Role
export const updateUserRoleController = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.params.userId;
    const { role } = req.body;

    if (typeof userId !== "string") {
      res.status(400).json({
        success: false,
        message: "Invalid user ID",
      });
      return;
    }

    const allowedRoles: UserRole[] = ["customer", "seller", "admin"];

    if (typeof role !== "string" || !allowedRoles.includes(role as UserRole)) {
      res.status(400).json({
        success: false,
        message: "Role must be customer, seller, or admin",
      });
      return;
    }

    const user = await updateUserRole(
      userId,
      req.user!.id,
      role as UserRole
    );

    res.status(200).json({
      success: true,
      message: "User role updated successfully",
      data: user,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to update user role";

    const statusCode =
      message === "Invalid user ID"
        ? 400
        : message === "You cannot change your own role"
        ? 403
        : message === "User not found"
        ? 404
        : 500;

    res.status(statusCode).json({
      success: false,
      message,
    });
  }
};

// Admin: Get Store-Wise Revenue Analytics (Daily, Weekly, Monthly, Yearly)
export const getStoreRevenueAnalyticsController = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const search =
      typeof req.query.search === "string" ? req.query.search : undefined;
    const status = req.query.status;

    const allowedStatuses: StoreStatus[] = ["active", "suspended"];

    if (
      status !== undefined &&
      status !== "" &&
      (typeof status !== "string" ||
        !allowedStatuses.includes(status as StoreStatus))
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid store status filter",
      });
      return;
    }

    const result = await getStoreRevenueAnalytics(
      search,
      status ? (status as StoreStatus) : undefined
    );

    res.status(200).json({
      success: true,
      message: "Store revenue analytics fetched successfully",
      data: result,
    });
  } catch {
    res.status(500).json({
      success: false,
      message: "Failed to fetch store revenue analytics",
    });
  }
};

// Admin: Get Single Store Revenue & Sales Details
export const getStoreRevenueDetailsController = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const storeId = req.params.storeId;

    if (typeof storeId !== "string") {
      res.status(400).json({
        success: false,
        message: "Invalid store ID",
      });
      return;
    }

    const result = await getStoreRevenueDetails(storeId);

    res.status(200).json({
      success: true,
      message: "Store revenue details fetched successfully",
      data: result,
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to fetch store revenue details";

    const statusCode =
      message === "Invalid store ID"
        ? 400
        : message === "Store not found"
        ? 404
        : 500;

    res.status(statusCode).json({
      success: false,
      message,
    });
  }
};
