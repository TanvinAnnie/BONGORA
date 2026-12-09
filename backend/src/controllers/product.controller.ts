
import { Request, Response } from "express";
import { AuthRequest } from "../middlewares/auth.middleware";
import {
  createProduct,
  getMyProducts,
  getProductById,
  updateProduct,
  deleteProduct,
  publishProduct,
  unpublishProduct,
  getPublicProducts,
  getPublicProductById,
  getPublicProductReviews,
  PublicProductFilters,
} from "../services/product.service";
import uploadToCloudinary from "../utils/cloudinaryUpload";
import cloudinary from "../config/cloudinary";

// ============================================
// Customer: Public Product Listing
// ============================================

export const getPublicProductsController = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const page = Number(req.query.page ?? 1);
    const limit = Number(req.query.limit ?? 12);

    const minPrice =
      req.query.minPrice !== undefined
        ? Number(req.query.minPrice)
        : undefined;

    const maxPrice =
      req.query.maxPrice !== undefined
        ? Number(req.query.maxPrice)
        : undefined;

    const availability = req.query.availability;

    if (
      typeof req.query.search !== "undefined" &&
      typeof req.query.search !== "string"
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid search value",
      });
      return;
    }

    if (
      typeof req.query.category !== "undefined" &&
      typeof req.query.category !== "string"
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid category value",
      });
      return;
    }

    const storeParam = req.query.store ?? req.query.seller;

    if (
      typeof storeParam !== "undefined" &&
      typeof storeParam !== "string"
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid store/seller value",
      });
      return;
    }

    if (
      typeof req.query.size !== "undefined" &&
      typeof req.query.size !== "string"
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid size value",
      });
      return;
    }

    if (
      typeof req.query.color !== "undefined" &&
      typeof req.query.color !== "string"
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid color value",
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

    if (
      (req.query.minPrice !== undefined &&
        (!Number.isFinite(minPrice) || minPrice! < 0)) ||
      (req.query.maxPrice !== undefined &&
        (!Number.isFinite(maxPrice) || maxPrice! < 0))
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid price range",
      });
      return;
    }

    if (
      minPrice !== undefined &&
      maxPrice !== undefined &&
      minPrice > maxPrice
    ) {
      res.status(400).json({
        success: false,
        message: "Minimum price cannot exceed maximum price",
      });
      return;
    }

    if (
      availability !== undefined &&
      availability !== "in-stock" &&
      availability !== "out-of-stock"
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid availability filter",
      });
      return;
    }

    const filters: PublicProductFilters = {
      search: req.query.search as string | undefined,
      category: req.query.category as string | undefined,
      store: storeParam as string | undefined,
      size: req.query.size as string | undefined,
      color: req.query.color as string | undefined,
      minPrice,
      maxPrice,
      availability: availability as
        | "in-stock"
        | "out-of-stock"
        | undefined,
      page,
      limit,
    };

    const result = await getPublicProducts(filters);

    res.status(200).json({
      success: true,
      message: "Products fetched successfully",
      data: result,
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to fetch products";

    const statusCode =
      message === "Invalid pagination values" ||
      message === "Invalid minimum price" ||
      message === "Invalid maximum price" ||
      message === "Minimum price cannot exceed maximum price" ||
      message === "Invalid availability filter"
        ? 400
        : 500;

    res.status(statusCode).json({
      success: false,
      message,
    });
  }
};

// ============================================
// Customer: Public Product Details
// ============================================

export const getPublicProductByIdController = async (
  req: Request,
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

    const product = await getPublicProductById(productId);

    res.status(200).json({
      success: true,
      message: "Product fetched successfully",
      data: product,
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to fetch product";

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

// ============================================
// Customer: Public Product Reviews
// ============================================

export const getPublicProductReviewsController = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const productId = req.params.productId;
    const page = Number(req.query.page ?? 1);
    const limit = Number(req.query.limit ?? 10);

    if (typeof productId !== "string") {
      res.status(400).json({
        success: false,
        message: "Invalid product ID",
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

    const result = await getPublicProductReviews(
      productId,
      page,
      limit,
    );

    res.status(200).json({
      success: true,
      message: "Product reviews fetched successfully",
      data: result,
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to fetch product reviews";

    const statusCode =
      message === "Invalid product ID" ||
      message === "Invalid pagination values"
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
// ============================================
// Seller: Create Product
// ============================================

export const createProductController = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  let uploadedPublicId: string | undefined;

  try {
    const userId = req.user!.id;

    if (!req.file) {
      res.status(400).json({
        success: false,
        message: "Product image is required",
      });
      return;
    }

    const uploadResult = await uploadToCloudinary(
      req.file.buffer,
      "bongora/products"
    );

    uploadedPublicId = uploadResult.public_id;

    const product = await createProduct(
      userId,
      req.body,
      uploadResult.secure_url,
      uploadResult.public_id
    );

    res.status(201).json({
      success: true,
      message: "Product created successfully",
      data: product,
    });
  } catch (error) {
    if (uploadedPublicId) {
      try {
        await cloudinary.uploader.destroy(uploadedPublicId);
      } catch {
        // Ignore cleanup errors
      }
    }

    const message =
      error instanceof Error ? error.message : "Failed to create product";

    const statusCode =
      message === "Invalid user ID"
        ? 400
        : message === "Store not found" ||
            message === "Category not found or inactive"
          ? 404
          : message === "Your store is suspended"
            ? 403
            : 500;

    res.status(statusCode).json({
      success: false,
      message,
    });
  }
};

// ============================================
// Seller: Get Own Products
// ============================================

export const getMyProductsController = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.user!.id;

    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 10;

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

    const result = await getMyProducts(userId, page, limit);

    res.status(200).json({
      success: true,
      message: "Products fetched successfully",
      data: result,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to fetch products";

    const statusCode =
      message === "Invalid user ID"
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

// ============================================
// Seller: Get Own Product by ID
// ============================================

export const getProductByIdController = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.user!.id;
    const productId = req.params.productId;

    if (typeof productId !== "string") {
      res.status(400).json({
        success: false,
        message: "Invalid product ID",
      });
      return;
    }

    const product = await getProductById(userId, productId);

    res.status(200).json({
      success: true,
      message: "Product fetched successfully",
      data: product,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to fetch product";

    const statusCode =
      message === "Invalid user ID" || message === "Invalid product ID"
        ? 400
        : message === "Store not found" || message === "Product not found"
          ? 404
          : message === "Your store is suspended"
            ? 403
            : 500;

    res.status(statusCode).json({
      success: false,
      message,
    });
  }
};

// ============================================
// Seller: Update Product
// ============================================

export const updateProductController = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  let uploadedPublicId: string | undefined;

  try {
    const userId = req.user!.id;
    const productId = req.params.productId;

    if (typeof productId !== "string") {
      res.status(400).json({
        success: false,
        message: "Invalid product ID",
      });
      return;
    }

    let imageUrl: string | undefined;
    let imagePublicId: string | undefined;

    if (req.file) {
      const uploadResult = await uploadToCloudinary(
        req.file.buffer,
        "bongora/products"
      );

      imageUrl = uploadResult.secure_url;
      imagePublicId = uploadResult.public_id;
      uploadedPublicId = uploadResult.public_id;
    }

    const product = await updateProduct(
      userId,
      productId,
      req.body,
      imageUrl,
      imagePublicId
    );

    res.status(200).json({
      success: true,
      message: "Product updated successfully",
      data: product,
    });
  } catch (error) {
    if (uploadedPublicId) {
      try {
        await cloudinary.uploader.destroy(uploadedPublicId);
      } catch {
        // Ignore cleanup errors
      }
    }

    const message =
      error instanceof Error ? error.message : "Failed to update product";

    const statusCode =
      message === "Invalid user ID" ||
      message === "Invalid product ID" ||
      message === "Add at least one product variant before publishing" ||
      message === "Product image identifier is required"
        ? 400
        : message === "Store not found" ||
            message === "Product not found" ||
            message === "Category not found or inactive"
          ? 404
          : message === "Your store is suspended"
            ? 403
            : 500;

    res.status(statusCode).json({
      success: false,
      message,
    });
  }
};

// ============================================
// Seller: Delete Product
// ============================================

export const deleteProductController = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.user!.id;
    const productId = req.params.productId;

    if (typeof productId !== "string") {
      res.status(400).json({
        success: false,
        message: "Invalid product ID",
      });
      return;
    }

    const result = await deleteProduct(userId, productId);

    res.status(200).json({
      success: true,
      message: "Product deleted successfully",
      data: result,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to delete product";

    const statusCode =
      message === "Invalid user ID" || message === "Invalid product ID"
        ? 400
        : message === "Store not found" || message === "Product not found"
          ? 404
          : message === "Your store is suspended"
            ? 403
            : 500;

    res.status(statusCode).json({
      success: false,
      message,
    });
  }
};

// ============================================
// Seller: Publish Product
// ============================================

export const publishProductController = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.user!.id;
    const productId = req.params.productId;

    if (typeof productId !== "string") {
      res.status(400).json({
        success: false,
        message: "Invalid product ID",
      });
      return;
    }

    const product = await publishProduct(userId, productId);

    res.status(200).json({
      success: true,
      message: "Product published successfully",
      data: product,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to publish product";

    const statusCode =
      message === "Invalid user ID" ||
      message === "Invalid product ID" ||
      message === "Add at least one product variant before publishing"
        ? 400
        : message === "Store not found" ||
            message === "Product not found" ||
            message === "Product category is inactive"
          ? 404
          : message === "Your store is suspended"
            ? 403
            : 500;

    res.status(statusCode).json({
      success: false,
      message,
    });
  }
};

// ============================================
// Seller: Unpublish Product
// ============================================

export const unpublishProductController = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.user!.id;
    const productId = req.params.productId;

    if (typeof productId !== "string") {
      res.status(400).json({
        success: false,
        message: "Invalid product ID",
      });
      return;
    }

    const product = await unpublishProduct(userId, productId);

    res.status(200).json({
      success: true,
      message: "Product moved to draft successfully",
      data: product,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to unpublish product";

    const statusCode =
      message === "Invalid user ID" || message === "Invalid product ID"
        ? 400
        : message === "Store not found" || message === "Product not found"
          ? 404
          : message === "Your store is suspended"
            ? 403
            : 500;

    res.status(statusCode).json({
      success: false,
      message,
    });
  }
};
