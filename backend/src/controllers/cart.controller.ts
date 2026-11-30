
import { Response } from "express";
import { AuthRequest } from "../middlewares/auth.middleware";

import {
  getMyCart,
  addItemToCart,
  updateCartItemQuantity,
  removeItemFromCart,
  clearMyCart,
} from "../services/cart.service";

// Get Customer Cart
export const getCartController = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const cart = await getMyCart(req.user!.id);

    res.status(200).json({
      success: true,
      message: "Cart fetched successfully",
      data: cart,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message:
        error instanceof Error ? error.message : "Failed to fetch cart",
    });
  }
};

// Add Product Variant to Cart
export const addToCartController = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const { productId, variantId, quantity } = req.body;

    const cart = await addItemToCart(
      req.user!.id,
      productId,
      variantId,
      quantity
    );

    res.status(200).json({
      success: true,
      message: "Product added to cart successfully",
      data: cart,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to add product to cart";

    const statusCode =
      message.includes("Invalid") ||
      message.includes("Quantity") ||
      message.includes("exceeds") ||
      message.includes("Insufficient")
        ? 400
        : message.includes("not found") ||
            message.includes("unavailable")
          ? 404
          : 500;

    res.status(statusCode).json({
      success: false,
      message,
    });
  }
};

// Update Cart Item Quantity
export const updateCartItemController = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const paramVariantId = req.params.variantId;
const variantId = Array.isArray(paramVariantId)
  ? paramVariantId[0]
  : paramVariantId;

if (!variantId) {
  res.status(400).json({
    success: false,
    message: "Variant ID is required",
  });
  return;
}

const { quantity } = req.body;

    const cart = await updateCartItemQuantity(
      req.user!.id,
      variantId,
      quantity
    );

    res.status(200).json({
      success: true,
      message: "Cart item quantity updated successfully",
      data: cart,
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to update cart item";

    const statusCode =
      message.includes("Invalid") ||
      message.includes("Quantity") ||
      message.includes("exceeds")
        ? 400
        : message.includes("not found") ||
            message.includes("unavailable")
          ? 404
          : 500;

    res.status(statusCode).json({
      success: false,
      message,
    });
  }
};

// Remove Cart Item
export const removeCartItemController = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const paramVariantId = req.params.variantId;
const variantId = Array.isArray(paramVariantId)
  ? paramVariantId[0]
  : paramVariantId;

if (!variantId) {
  res.status(400).json({
    success: false,
    message: "Variant ID is required",
  });
  return;
}

    const cart = await removeItemFromCart(
      req.user!.id,
      variantId
    );

    res.status(200).json({
      success: true,
      message: "Product removed from cart successfully",
      data: cart,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to remove cart item";

    const statusCode =
      message.includes("Invalid") ||
      message.includes("not found")
        ? 404
        : 500;

    res.status(statusCode).json({
      success: false,
      message,
    });
  }
};

// Clear Customer Cart
export const clearCartController = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const cart = await clearMyCart(req.user!.id);

    res.status(200).json({
      success: true,
      message: "Cart cleared successfully",
      data: cart,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to clear cart";

    res.status(message === "Cart not found" ? 404 : 500).json({
      success: false,
      message,
    });
  }
};
