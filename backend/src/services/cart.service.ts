import mongoose from "mongoose";

import Cart from "../models/Cart";
import Product from "../models/Product";
import ProductVariant from "../models/ProductVariant";
import Store from "../models/Store";
import Category from "../models/Category";

// 10-minute cart reservation window
export const CART_RESERVATION_MS = 10 * 60 * 1000;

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

// Release expired cart item reservations and restore stock atomically
export const releaseExpiredCartReservations = async (
  customerId?: string
): Promise<void> => {
  const now = new Date();
  const query: Record<string, unknown> = {
    "items.reservedUntil": { $lte: now },
  };

  if (customerId) {
    query.customer = customerId;
  }

  const cartsWithExpired = await Cart.find(query).select("_id").lean();

  for (const cartRef of cartsWithExpired) {
    const session = await mongoose.startSession();
    try {
      await session.withTransaction(async () => {
        const cart = await Cart.findById(cartRef._id).session(session);
        if (!cart || cart.items.length === 0) return;

        const cutoff = new Date();
        const expiredItems = cart.items.filter(
          (item) => item.reservedUntil && item.reservedUntil <= cutoff
        );

        if (expiredItems.length === 0) return;

        for (const item of expiredItems) {
          await ProductVariant.updateOne(
            { _id: item.variant },
            { $inc: { stock: item.quantity } },
            { session }
          );
        }

        cart.items = cart.items.filter(
          (item) => !item.reservedUntil || item.reservedUntil > cutoff
        );

        await cart.save({ session });
      });
    } finally {
      await session.endSession();
    }
  }
};

// Get Customer Cart
export const getMyCart = async (customerId: string) => {
  validateObjectId(customerId, "customer ID");

  await releaseExpiredCartReservations(customerId);

  const cart = await Cart.findOne({
    customer: customerId,
  })
    .populate({
      path: "items.product",
      select: "name price image status category store",
      populate: [
        {
          path: "category",
          select: "name slug isActive",
          match: { isActive: true },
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
    const createdCart = await Cart.create({
      customer: customerId,
      items: [],
    });

    return {
      ...createdCart.toObject(),
      subtotal: 0,
      totalItems: 0,
      hasUnavailableItems: false,
      unavailableItems: [],
      reservationMinutes: 10,
    };
  }

  let subtotal = 0;
  let totalItems = 0;
  const unavailableItems: Array<{
    productId?: string;
    variantId?: string;
    reason: string;
  }> = [];

  for (const item of cart.items) {
    const product = item.product as unknown as {
      _id?: { toString(): string };
      price?: number;
      status?: string;
      category?: { _id?: unknown } | null;
      store?: { status?: string } | null;
    } | null;

    const variant = item.variant as unknown as {
      _id?: { toString(): string };
      stock?: number;
    } | null;

    totalItems += item.quantity;

    if (!product || product.status !== "published") {
      unavailableItems.push({
        productId: product?._id?.toString(),
        variantId: variant?._id?.toString(),
        reason: "Product is no longer available",
      });
      continue;
    }

    if (!product.store || product.store.status !== "active") {
      unavailableItems.push({
        productId: product._id?.toString(),
        variantId: variant?._id?.toString(),
        reason: "Store is currently unavailable",
      });
      continue;
    }

    if (!product.category) {
      unavailableItems.push({
        productId: product._id?.toString(),
        variantId: variant?._id?.toString(),
        reason: "Product category is inactive",
      });
      continue;
    }

    if (!variant) {
      unavailableItems.push({
        productId: product._id?.toString(),
        reason: "Selected variant is no longer available",
      });
      continue;
    }

    subtotal += (product.price ?? 0) * item.quantity;
  }

  subtotal = Math.round((subtotal + Number.EPSILON) * 100) / 100;

  return {
    ...cart,
    subtotal,
    totalItems,
    hasUnavailableItems: unavailableItems.length > 0,
    unavailableItems,
    reservationMinutes: 10,
  };
};

// Add Product Variant to Cart (reserves stock for 10 minutes)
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

  await releaseExpiredCartReservations(customerId);

  const session = await mongoose.startSession();

  try {
    await session.withTransaction(async () => {
      // Verify Product
      const product = await Product.findOne({
        _id: productId,
        status: "published",
      })
        .session(session)
        .lean();

      if (!product) {
        throw new Error("Product not found or unavailable");
      }

      // Verify Store
      const store = await Store.findOne({
        _id: product.store,
        status: "active",
      })
        .session(session)
        .lean();

      if (!store) {
        throw new Error("Product store is unavailable");
      }

      // Verify Category
      const category = await Category.findOne({
        _id: product.category,
        isActive: true,
      })
        .session(session)
        .lean();

      if (!category) {
        throw new Error("Product category is unavailable");
      }

      // Atomically reserve stock from ProductVariant
      const stockUpdate = await ProductVariant.updateOne(
        {
          _id: variantId,
          product: productId,
          stock: { $gte: quantity },
        },
        {
          $inc: { stock: -quantity },
        },
        { session }
      );

      if (stockUpdate.matchedCount === 0) {
        const exists = await ProductVariant.exists({
          _id: variantId,
          product: productId,
        }).session(session);
        if (!exists) {
          throw new Error("Product variant not found");
        }
        throw new Error("Insufficient stock for this variant");
      }

      let cart = await Cart.findOne({
        customer: customerId,
      }).session(session);

      if (!cart) {
        cart = new Cart({
          customer: customerId,
          items: [],
        });
      }

      const reservedUntil = new Date(Date.now() + CART_RESERVATION_MS);

      const existingItem = cart.items.find(
        (item) => item.variant.toString() === variantId
      );

      if (existingItem) {
        existingItem.quantity += quantity;
        existingItem.reservedUntil = reservedUntil;
      } else {
        cart.items.push({
          product: product._id,
          variant: new mongoose.Types.ObjectId(variantId),
          quantity,
          reservedUntil,
        });
      }

      await cart.save({ session });
    });
  } finally {
    await session.endSession();
  }

  return getMyCart(customerId);
};

// Update Cart Item Quantity (adjusts reserved stock & resets 10-min timer)
export const updateCartItemQuantity = async (
  customerId: string,
  variantId: string,
  quantity: number
) => {
  validateObjectId(customerId, "customer ID");
  validateObjectId(variantId, "variant ID");
  validateQuantity(quantity);

  await releaseExpiredCartReservations(customerId);

  const session = await mongoose.startSession();

  try {
    await session.withTransaction(async () => {
      const cart = await Cart.findOne({
        customer: customerId,
      }).session(session);

      if (!cart) {
        throw new Error("Cart not found");
      }

      const cartItem = cart.items.find(
        (item) => item.variant.toString() === variantId
      );

      if (!cartItem) {
        throw new Error("Cart item not found or reservation expired");
      }

      const product = await Product.findOne({
        _id: cartItem.product,
        status: "published",
      })
        .session(session)
        .lean();

      if (!product) {
        throw new Error("Product is unavailable");
      }

      const store = await Store.findOne({
        _id: product.store,
        status: "active",
      })
        .session(session)
        .lean();

      if (!store) {
        throw new Error("Product store is unavailable");
      }

      const category = await Category.findOne({
        _id: product.category,
        isActive: true,
      })
        .session(session)
        .lean();

      if (!category) {
        throw new Error("Product category is unavailable");
      }

      const delta = quantity - cartItem.quantity;

      if (delta > 0) {
        const stockUpdate = await ProductVariant.updateOne(
          {
            _id: variantId,
            product: cartItem.product,
            stock: { $gte: delta },
          },
          { $inc: { stock: -delta } },
          { session }
        );

        if (stockUpdate.modifiedCount !== 1) {
          throw new Error("Requested quantity exceeds available stock");
        }
      } else if (delta < 0) {
        await ProductVariant.updateOne(
          {
            _id: variantId,
            product: cartItem.product,
          },
          { $inc: { stock: Math.abs(delta) } },
          { session }
        );
      }

      cartItem.quantity = quantity;
      cartItem.reservedUntil = new Date(Date.now() + CART_RESERVATION_MS);

      await cart.save({ session });
    });
  } finally {
    await session.endSession();
  }

  return getMyCart(customerId);
};

// Remove Item from Cart (restores reserved stock)
export const removeItemFromCart = async (
  customerId: string,
  variantId: string
) => {
  validateObjectId(customerId, "customer ID");
  validateObjectId(variantId, "variant ID");

  await releaseExpiredCartReservations(customerId);

  const session = await mongoose.startSession();

  try {
    await session.withTransaction(async () => {
      const cart = await Cart.findOne({
        customer: customerId,
      }).session(session);

      if (!cart) {
        throw new Error("Cart not found");
      }

      const targetItem = cart.items.find(
        (item) => item.variant.toString() === variantId
      );

      if (!targetItem) {
        throw new Error("Cart item not found");
      }

      await ProductVariant.updateOne(
        { _id: targetItem.variant },
        { $inc: { stock: targetItem.quantity } },
        { session }
      );

      cart.items = cart.items.filter(
        (item) => item.variant.toString() !== variantId
      );

      await cart.save({ session });
    });
  } finally {
    await session.endSession();
  }

  return getMyCart(customerId);
};

// Clear Customer Cart (restores all reserved stock)
export const clearMyCart = async (customerId: string) => {
  validateObjectId(customerId, "customer ID");

  await releaseExpiredCartReservations(customerId);

  const session = await mongoose.startSession();
  let updatedCart = null;

  try {
    await session.withTransaction(async () => {
      const cart = await Cart.findOne({
        customer: customerId,
      }).session(session);

      if (!cart) {
        throw new Error("Cart not found");
      }

      for (const item of cart.items) {
        await ProductVariant.updateOne(
          { _id: item.variant },
          { $inc: { stock: item.quantity } },
          { session }
        );
      }

      cart.items = [];
      await cart.save({ session });
      updatedCart = cart;
    });
  } finally {
    await session.endSession();
  }

  return updatedCart;
};
