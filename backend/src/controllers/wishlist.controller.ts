
import { Response } from "express";
import { AuthRequest } from "../middlewares/auth.middleware";

import {
  getMyWishlist,
  addProductToWishlist,
  removeProductFromWishlist,
} from "../services/wishlist.service";

// Get My Wishlist
export const getWishlistController = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const wishlist = await getMyWishlist(req.user!.id);

    res.status(200).json({
      success: true,
      message: "Wishlist fetched successfully",
      data: wishlist,
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to fetch wishlist";

    const statusCode =
      message === "Invalid customer ID" ? 400 : 500;

    res.status(statusCode).json({
      success: false,
      message,
    });
  }
};

// Add Product to Wishlist
export const addToWishlistController = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const { productId } = req.body;

    if (
      typeof productId !== "string" ||
      !productId.trim()
    ) {
      res.status(400).json({
        success: false,
        message: "Product ID is required",
      });
      return;
    }

    const wishlist = await addProductToWishlist(
      req.user!.id,
      productId
    );

    res.status(200).json({
      success: true,
      message: "Product added to wishlist successfully",
      data: wishlist,
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to add product to wishlist";

    const statusCode =
      message === "Invalid customer or product ID" ? 400 :
      message === "Product not found or unavailable" ? 404 : 500;

    res.status(statusCode).json({
      success: false,
      message,
    });
  }
};

// Remove Product from Wishlist
export const removeFromWishlistController = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const { productId } = req.params;

    if (!productId || typeof productId !== "string") {
      res.status(400).json({
        success: false,
        message: "Product ID is required",
      });
      return;
    }

    const wishlist = await removeProductFromWishlist(
      req.user!.id,
      productId
    );

    res.status(200).json({
      success: true,
      message: "Product removed from wishlist successfully",
      data: wishlist,
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to remove product from wishlist";

    const statusCode =
      message === "Invalid customer or product ID" ? 400 :
      message === "Wishlist not found" ? 404 : 500;

    res.status(statusCode).json({
      success: false,
      message,
    });
  }
};
