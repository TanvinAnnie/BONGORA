
import mongoose from "mongoose";
import Product from "../models/Product";
import ProductVariant from "../models/ProductVariant";
import Store from "../models/Store";
import Category from "../models/Category";
import cloudinary from "../config/cloudinary";
import Review from "../models/Review";
import {
  CreateProductInput,
  UpdateProductInput,
} from "../validations/product.validation";

// ============================================
// Public Product Query Types
// ============================================

export interface PublicProductFilters {
  search?: string;
  category?: string;
  store?: string;
  minPrice?: number;
  maxPrice?: number;
  size?: string;
  color?: string;
  availability?: "in-stock" | "out-of-stock";
  page?: number;
  limit?: number;
}

// Escape special regex characters.
const escapeRegex = (value: string): string => {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

// ============================================
// Delete Cloudinary Image Safely
// ============================================

const deleteCloudinaryImage = async (
  publicId?: string
): Promise<void> => {
  if (!publicId) {
    return;
  }

  try {
    await cloudinary.uploader.destroy(publicId);
  } catch {
    // Cloudinary cleanup failure must not break database operations.
  }
};

// ============================================
// Check Whether Product Can Be Published
// ============================================

const validateProductForPublishing = async (
  productId: mongoose.Types.ObjectId,
  categoryId: mongoose.Types.ObjectId
) => {
  const variantCount = await ProductVariant.countDocuments({
    product: productId,
  });

  if (variantCount === 0) {
    throw new Error("Add at least one product variant before publishing");
  }

  const category = await Category.findOne({
    _id: categoryId,
    isActive: true,
  });

  if (!category) {
    throw new Error("Product category is inactive");
  }
};

// ============================================
// Create Product
// ============================================

export const createProduct = async (
  userId: string,
  data: CreateProductInput,
  imageUrl: string,
  imagePublicId: string
) => {
  if (!mongoose.Types.ObjectId.isValid(userId)) {
    throw new Error("Invalid user ID");
  }

  if (!imageUrl || !imagePublicId) {
    throw new Error("Product image is required");
  }

  const store = await Store.findOne({
    owner: userId,
  });

  if (!store) {
    throw new Error("Store not found");
  }

  if (store.status !== "active") {
    throw new Error("Your store is suspended");
  }

  const category = await Category.findOne({
    _id: data.category,
    isActive: true,
  });

  if (!category) {
    throw new Error("Category not found or inactive");
  }

  // Every new product starts as draft.
  // Seller must add variants before publishing.
  const product = await Product.create({
    store: store._id,
    category: data.category,
    name: data.name,
    description: data.description,
    price: data.price,
    image: imageUrl,
    imagePublicId,
    status: "draft",
  });

  return product;
};

// ============================================
// Get Seller's Own Products
// ============================================

export const getMyProducts = async (
  userId: string,
  page = 1,
  limit = 10
) => {
  if (!mongoose.Types.ObjectId.isValid(userId)) {
    throw new Error("Invalid user ID");
  }

  const store = await Store.findOne({
    owner: userId,
  });

  if (!store) {
    throw new Error("Store not found");
  }

  const skip = (page - 1) * limit;

  const [products, total] = await Promise.all([
    Product.find({
      store: store._id,
    })
      .populate("category", "name slug")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),

    Product.countDocuments({
      store: store._id,
    }),
  ]);

  return {
    products,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
};

// ============================================
// Get Seller's Own Product by ID
// ============================================

export const getProductById = async (
  userId: string,
  productId: string
) => {
  if (!mongoose.Types.ObjectId.isValid(userId)) {
    throw new Error("Invalid user ID");
  }

  if (!mongoose.Types.ObjectId.isValid(productId)) {
    throw new Error("Invalid product ID");
  }

  const store = await Store.findOne({
    owner: userId,
  });

  if (!store) {
    throw new Error("Store not found");
  }

  const product = await Product.findOne({
    _id: productId,
    store: store._id,
  }).populate("category", "name slug");

  if (!product) {
    throw new Error("Product not found");
  }

  return product;
};

// ============================================
// Update Seller's Own Product
// ============================================

export const updateProduct = async (
  userId: string,
  productId: string,
  data: UpdateProductInput,
  imageUrl?: string,
  imagePublicId?: string
) => {
  if (!mongoose.Types.ObjectId.isValid(userId)) {
    throw new Error("Invalid user ID");
  }

  if (!mongoose.Types.ObjectId.isValid(productId)) {
    throw new Error("Invalid product ID");
  }

  const store = await Store.findOne({
    owner: userId,
  });

  if (!store) {
    throw new Error("Store not found");
  }

  if (store.status !== "active") {
    throw new Error("Your store is suspended");
  }

  const product = await Product.findOne({
    _id: productId,
    store: store._id,
  });

  if (!product) {
    throw new Error("Product not found");
  }

  let categoryId = product.category;

  if (data.category !== undefined) {
    const category = await Category.findOne({
      _id: data.category,
      isActive: true,
    });

    if (!category) {
      throw new Error("Category not found or inactive");
    }

    categoryId = new mongoose.Types.ObjectId(data.category);
  }

  if (data.status === "published") {
    if (store.status !== "active") {
      throw new Error("Your store is suspended");
    }

    await validateProductForPublishing(
      product._id,
      categoryId
    );
  }

  if (data.name !== undefined) {
    product.name = data.name;
  }

  if (data.description !== undefined) {
    product.description = data.description;
  }

  if (data.price !== undefined) {
    product.price = data.price;
  }

  if (data.category !== undefined) {
    product.category = categoryId;
  }

  if (data.status !== undefined) {
    product.status = data.status;
  }

  const oldImagePublicId = product.imagePublicId;

  if (imageUrl !== undefined) {
    if (!imagePublicId) {
      throw new Error("Product image identifier is required");
    }

    product.image = imageUrl;
    product.imagePublicId = imagePublicId;
  }

  await product.save();

  if (
    imageUrl !== undefined &&
    oldImagePublicId &&
    oldImagePublicId !== imagePublicId
  ) {
    await deleteCloudinaryImage(oldImagePublicId);
  }

  return product;
};

// ============================================
// Delete Seller's Own Product
// ============================================

export const deleteProduct = async (
  userId: string,
  productId: string
) => {
  if (!mongoose.Types.ObjectId.isValid(userId)) {
    throw new Error("Invalid user ID");
  }

  if (!mongoose.Types.ObjectId.isValid(productId)) {
    throw new Error("Invalid product ID");
  }

  const store = await Store.findOne({
    owner: userId,
  });

  if (!store) {
    throw new Error("Store not found");
  }

  if (store.status !== "active") {
    throw new Error("Your store is suspended");
  }

  const product = await Product.findOne({
    _id: productId,
    store: store._id,
  });

  if (!product) {
    throw new Error("Product not found");
  }

  const imagePublicId = product.imagePublicId;

  await ProductVariant.deleteMany({
    product: product._id,
  });

  await product.deleteOne();

  await deleteCloudinaryImage(imagePublicId);

  return {
    productId: product._id,
    message: "Product deleted successfully",
  };
};

// ============================================
// Publish Product
// ============================================

export const publishProduct = async (
  userId: string,
  productId: string
) => {
  if (!mongoose.Types.ObjectId.isValid(userId)) {
    throw new Error("Invalid user ID");
  }

  if (!mongoose.Types.ObjectId.isValid(productId)) {
    throw new Error("Invalid product ID");
  }

  const store = await Store.findOne({
    owner: userId,
  });

  if (!store) {
    throw new Error("Store not found");
  }

  if (store.status !== "active") {
    throw new Error("Your store is suspended");
  }

  const product = await Product.findOne({
    _id: productId,
    store: store._id,
  });

  if (!product) {
    throw new Error("Product not found");
  }

  await validateProductForPublishing(
    product._id,
    product.category
  );

  product.status = "published";

  await product.save();

  return product;
};

// ============================================
// Unpublish Product
// ============================================

export const unpublishProduct = async (
  userId: string,
  productId: string
) => {
  if (!mongoose.Types.ObjectId.isValid(userId)) {
    throw new Error("Invalid user ID");
  }

  if (!mongoose.Types.ObjectId.isValid(productId)) {
    throw new Error("Invalid product ID");
  }

  const store = await Store.findOne({
    owner: userId,
  });

  if (!store) {
    throw new Error("Store not found");
  }

  const product = await Product.findOne({
    _id: productId,
    store: store._id,
  });

  if (!product) {
    throw new Error("Product not found");
  }

  product.status = "draft";

  await product.save();

  return product;
};

// ============================================
// Customer: Public Product Listing
// ============================================

export const getPublicProducts = async (
  filters: PublicProductFilters = {}
) => {
  const {
    search,
    category,
    store,
    minPrice,
    maxPrice,
    size,
    color,
    availability,
    page = 1,
    limit = 12,
  } = filters;

  if (
    !Number.isInteger(page) ||
    !Number.isInteger(limit) ||
    page < 1 ||
    limit < 1 ||
    limit > 100
  ) {
    throw new Error("Invalid pagination values");
  }

  if (
    minPrice !== undefined &&
    (!Number.isFinite(minPrice) || minPrice < 0)
  ) {
    throw new Error("Invalid minimum price");
  }

  if (
    maxPrice !== undefined &&
    (!Number.isFinite(maxPrice) || maxPrice < 0)
  ) {
    throw new Error("Invalid maximum price");
  }

  if (
    minPrice !== undefined &&
    maxPrice !== undefined &&
    minPrice > maxPrice
  ) {
    throw new Error("Minimum price cannot exceed maximum price");
  }

  if (
    availability !== undefined &&
    availability !== "in-stock" &&
    availability !== "out-of-stock"
  ) {
    throw new Error("Invalid availability filter");
  }

  // Only active stores can display public products.
  let activeStoreIds: mongoose.Types.ObjectId[];

  if (store?.trim()) {
    const storeFilterValue = store.trim();
    const selectedStore = mongoose.Types.ObjectId.isValid(storeFilterValue)
      ? await Store.findOne({
          status: "active",
          $or: [{ _id: storeFilterValue }, { owner: storeFilterValue }],
        }).select("_id")
      : await Store.findOne({
          slug: storeFilterValue.toLowerCase(),
          status: "active",
        }).select("_id");

    if (!selectedStore) {
      return {
        products: [],
        pagination: {
          total: 0,
          page,
          limit,
          totalPages: 0,
        },
      };
    }

    activeStoreIds = [selectedStore._id];
  } else {
    activeStoreIds = await Store.distinct("_id", {
      status: "active",
    });
  }

  // Only active categories can display public products.
  let activeCategoryIds: mongoose.Types.ObjectId[];

  if (category) {
    const categoryQuery = mongoose.Types.ObjectId.isValid(category)
      ? { _id: category, isActive: true }
      : { slug: category.toLowerCase(), isActive: true };

    const selectedCategory = await Category.findOne(categoryQuery).select(
      "_id"
    );

    if (!selectedCategory) {
      return {
        products: [],
        pagination: {
          total: 0,
          page,
          limit,
          totalPages: 0,
        },
      };
    }

    activeCategoryIds = [selectedCategory._id];
  } else {
    activeCategoryIds = await Category.distinct("_id", {
      isActive: true,
    });
  }

  const productFilter: Record<string, unknown> = {
    status: "published",
    store: { $in: activeStoreIds },
    category: { $in: activeCategoryIds },
  };

  // Keyword search
  if (search?.trim()) {
    const searchRegex = new RegExp(
      escapeRegex(search.trim()),
      "i"
    );

    productFilter.$or = [
      { name: searchRegex },
      { description: searchRegex },
    ];
  }

  // Product price range
  if (minPrice !== undefined || maxPrice !== undefined) {
    const priceFilter: Record<string, number> = {};

    if (minPrice !== undefined) {
      priceFilter.$gte = minPrice;
    }

    if (maxPrice !== undefined) {
      priceFilter.$lte = maxPrice;
    }

    productFilter.price = priceFilter;
  }

  // Variant-level filters.
  // All supplied variant conditions must match the same variant.
  if (size || color || availability) {
    const variantFilter: Record<string, unknown> = {};

    if (size?.trim()) {
      variantFilter.size = size.trim().toUpperCase();
    }

    if (color?.trim()) {
      variantFilter.color = new RegExp(
        `^${escapeRegex(color.trim())}$`,
        "i"
      );
    }

    if (availability === "in-stock") {
      variantFilter.stock = { $gt: 0 };
    }

    if (availability === "out-of-stock") {
      variantFilter.stock = 0;
    }

    const matchingProductIds = await ProductVariant.distinct(
      "product",
      variantFilter
    );

    productFilter._id = {
      $in: matchingProductIds,
    };
  }

  const skip = (page - 1) * limit;

  const [products, total] = await Promise.all([
    Product.find(productFilter)
      .populate("category", "name slug")
      .populate("store", "storeName slug logo")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),

    Product.countDocuments(productFilter),
  ]);

  return {
    products,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
};

// ============================================
// Customer: Public Product Details
// ============================================

export const getPublicProductById = async (
  productId: string
) => {
  if (!mongoose.Types.ObjectId.isValid(productId)) {
    throw new Error("Invalid product ID");
  }

  const product = await Product.findOne({
    _id: productId,
    status: "published",
  })
    .populate({
      path: "store",
      match: { status: "active" },
      select: "storeName slug logo banner description",
    })
    .populate({
      path: "category",
      match: { isActive: true },
      select: "name slug",
    })
    .lean();

  if (!product || !product.store || !product.category) {
    throw new Error("Product not found");
  }

  const variants = await ProductVariant.find({
    product: product._id,
  })
    .select("size color sku stock")
    .sort({ size: 1, color: 1 })
    .lean();

  return {
    ...product,
    variants,
  };
};

// ============================================
// Customer: Public Approved Product Reviews
// ============================================

export const getPublicProductReviews = async (
  productId: string,
  page = 1,
  limit = 10,
) => {
  if (!mongoose.Types.ObjectId.isValid(productId)) {
    throw new Error("Invalid product ID");
  }

  if (
    !Number.isInteger(page) ||
    !Number.isInteger(limit) ||
    page < 1 ||
    limit < 1 ||
    limit > 100
  ) {
    throw new Error("Invalid pagination values");
  }

  // Only published products from active stores are publicly accessible.
  const product = await Product.findOne({
    _id: productId,
    status: "published",
  })
    .populate({
      path: "store",
      match: { status: "active" },
      select: "_id",
    })
    .lean();

  if (!product || !product.store) {
    throw new Error("Product not found");
  }

  const skip = (page - 1) * limit;

  const reviewFilter = {
    product: productId,
    status: "approved" as const,
  };

  const [reviews, totalReviews] = await Promise.all([
    Review.find(reviewFilter)
      .populate("customer", "name")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),

    Review.countDocuments(reviewFilter),
  ]);

  return {
    averageRating: product.averageRating ?? 0,
    reviewCount: product.reviewCount ?? 0,
    reviews,
    pagination: {
      totalReviews,
      currentPage: page,
      totalPages: Math.ceil(totalReviews / limit),
      limit,
      hasNextPage: page * limit < totalReviews,
      hasPreviousPage: page > 1,
    },
  };
};