
import mongoose from "mongoose";

import Wishlist from "../models/Wishlist";
import Product from "../models/Product";
import Store from "../models/Store";
import Category from "../models/Category";

const validateObjectId = (id: string): boolean => {
  return mongoose.Types.ObjectId.isValid(id);
};

// Get Customer Wishlist
export const getMyWishlist = async (customerId: string) => {
  if (!validateObjectId(customerId)) {
    throw new Error("Invalid customer ID");
  }

  let wishlist = await Wishlist.findOne({
    customer: customerId,
  }).populate({
    path: "products",
    match: { status: "published" },
    select: "name description price image category store",
    populate: [
      {
        path: "category",
        select: "name slug",
        match: { isActive: true },
      },
      {
        path: "store",
        select: "storeName slug",
        match: { status: "active" },
      },
    ],
  });

  if (!wishlist) {
    wishlist = await Wishlist.create({
      customer: customerId,
      products: [],
    });

    return wishlist;
  }

  const wishlistObj = wishlist.toObject();
  wishlistObj.products = (wishlistObj.products || []).filter((product) => {
    const p = product as unknown as {
      category?: unknown;
      store?: unknown;
    } | null;
    return Boolean(p && p.category && p.store);
  });

  return wishlistObj;
};

// Add Product to Wishlist
export const addProductToWishlist = async (
  customerId: string,
  productId: string
) => {
  if (
    !validateObjectId(customerId) ||
    !validateObjectId(productId)
  ) {
    throw new Error("Invalid customer or product ID");
  }

  const activeStoreIds = await Store.distinct("_id", {
    status: "active",
  });

  const activeCategoryIds = await Category.distinct("_id", {
    isActive: true,
  });

  const product = await Product.findOne()
    .where("_id")
    .equals(productId)
    .where("status")
    .equals("published")
    .where("store")
    .in(activeStoreIds)
    .where("category")
    .in(activeCategoryIds);

  if (!product) {
    throw new Error("Product not found or unavailable");
  }

  const wishlist = await Wishlist.findOneAndUpdate(
    { customer: customerId },
    {
      $addToSet: {
        products: product._id,
      },
    },
    {
      new: true,
      upsert: true,
      setDefaultsOnInsert: true,
    }
  );

  return wishlist;
};

// Remove Product from Wishlist
export const removeProductFromWishlist = async (
  customerId: string,
  productId: string
) => {
  if (
    !validateObjectId(customerId) ||
    !validateObjectId(productId)
  ) {
    throw new Error("Invalid customer or product ID");
  }

  const wishlist = await Wishlist.findOneAndUpdate(
    { customer: customerId },
    {
      $pull: {
        products: new mongoose.Types.ObjectId(productId),
      },
    },
    {
      new: true,
    }
  );

  if (!wishlist) {
    throw new Error("Wishlist not found");
  }

  return wishlist;
};
