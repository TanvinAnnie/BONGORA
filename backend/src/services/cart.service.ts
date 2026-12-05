
import mongoose from "mongoose";

import Cart from "../models/Cart";
import Product from "../models/Product";
import ProductVariant from "../models/ProductVariant";
import Store from "../models/Store";
import Category from "../models/Category";

// Validate MongoDB ObjectId
const validateObjectId = (id: string, fieldName: string) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new Error(`Invalid ${fieldName}`);
  }
};

// Validate quantity
const validateQuantity = (quantity: number) => {
  if (!Number.isInteger(quantity) || quantity < 1) {
    throw new Error("Quantity must be a positive integer");
  }
};

// Get Customer Cart
export const getMyCart = async (customerId: string) => {
  validateObjectId(customerId, "customer ID");

  const cart = await Cart.findOne({
    customer: customerId,
  })
    .populate({
      path: "items.product",
      select: "name price image status category store",
      populate: [
        {
          path: "category",
          select: "name slug",
        },
        {
          path: "store",
          select: "storeName slug status",
        },
      ],
    })
    .populate({
      path: "items.variant",
      select: "size color sku stock",
    })
    .lean();

  if (!cart) {
    return await Cart.create({
      customer: customerId,
      items: [],
    });
  }

  return cart;
};

// Add Product Variant to Cart
export const addItemToCart = async (
  customerId: string,
  productId: string,
  variantId: string,
  quantity: number
) => {
  validateObjectId(customerId, "customer ID");
  validateObjectId(productId, "product ID");
  validateObjectId(variantId, "variant ID");
  validateQuantity(quantity);

  // Verify Product
  const product = await Product.findOne({
    _id: productId,
    status: "published",
  }).lean();

  if (!product) {
    throw new Error("Product not found or unavailable");
  }

  // Verify Store
  const store = await Store.findOne({
    _id: product.store,
    status: "active",
  }).lean();

  if (!store) {
    throw new Error("Product store is unavailable");
  }

  // Verify Category
  const category = await Category.findOne({
    _id: product.category,
    isActive: true,
  }).lean();

  if (!category) {
    throw new Error("Product category is unavailable");
  }

  // Verify Product Variant
  const variant = await ProductVariant.findOne({
    _id: variantId,
    product: productId,
  });

  if (!variant) {
    throw new Error("Product variant not found");
  }

  if (variant.stock < quantity) {
    throw new Error("Insufficient stock for this variant");
  }

  // Find or Create Customer Cart
  let cart = await Cart.findOne({
    customer: customerId,
  });

  if (!cart) {
    cart = await Cart.create({
      customer: customerId,
      items: [],
    });
  }

  // Check Existing Cart Item
  const existingItem = cart.items.find(
    (item) => item.variant.toString() === variantId
  );

  if (existingItem) {
    const updatedQuantity = existingItem.quantity + quantity;

    if (updatedQuantity > variant.stock) {
      throw new Error("Requested quantity exceeds available stock");
    }

    existingItem.quantity = updatedQuantity;
  } else {
    cart.items.push({
      product: product._id,
      variant: variant._id,
      quantity,
    });
  }

  await cart.save();

  return getMyCart(customerId);
};

// Update Cart Item Quantity
export const updateCartItemQuantity = async (
  customerId: string,
  variantId: string,
  quantity: number
) => {
  validateObjectId(customerId, "customer ID");
  validateObjectId(variantId, "variant ID");
  validateQuantity(quantity);

  const cart = await Cart.findOne({
    customer: customerId,
  });

  if (!cart) {
    throw new Error("Cart not found");
  }

  const cartItem = cart.items.find(
    (item) => item.variant.toString() === variantId
  );

  if (!cartItem) {
    throw new Error("Cart item not found");
  }

  // Verify current Product and Variant availability
  const product = await Product.findOne({
    _id: cartItem.product,
    status: "published",
  }).lean();

  if (!product) {
    throw new Error("Product is unavailable");
  }

  const store = await Store.findOne({
    _id: product.store,
    status: "active",
  }).lean();

  if (!store) {
    throw new Error("Product store is unavailable");
  }

  const category = await Category.findOne({
    _id: product.category,
    isActive: true,
  }).lean();

  if (!category) {
    throw new Error("Product category is unavailable");
  }

  const variant = await ProductVariant.findOne({
    _id: variantId,
    product: cartItem.product,
  });

  if (!variant) {
    throw new Error("Product variant not found");
  }

  if (quantity > variant.stock) {
    throw new Error("Requested quantity exceeds available stock");
  }

  cartItem.quantity = quantity;

  await cart.save();

  return getMyCart(customerId);
};

// Remove Item from Cart
export const removeItemFromCart = async (
  customerId: string,
  variantId: string
) => {
  validateObjectId(customerId, "customer ID");
  validateObjectId(variantId, "variant ID");

  const cart = await Cart.findOne({
    customer: customerId,
  });

  if (!cart) {
    throw new Error("Cart not found");
  }

  const itemExists = cart.items.some(
    (item) => item.variant.toString() === variantId
  );

  if (!itemExists) {
    throw new Error("Cart item not found");
  }

  cart.items = cart.items.filter(
    (item) => item.variant.toString() !== variantId
  );

  await cart.save();

  return getMyCart(customerId);
};

// Clear Customer Cart
export const clearMyCart = async (customerId: string) => {
  validateObjectId(customerId, "customer ID");

  const cart = await Cart.findOne({
    customer: customerId,
  });

  if (!cart) {
    throw new Error("Cart not found");
  }

  cart.items = [];

  await cart.save();

  return cart;
};
