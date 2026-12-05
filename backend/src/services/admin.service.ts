
import mongoose from "mongoose";
import SellerApplication from "../models/SellerApplication";
import Store from "../models/Store";
import User from "../models/User";
import Product from "../models/Product";
import ProductVariant from "../models/ProductVariant";
import Category from "../models/Category";
import cloudinary from "../config/cloudinary";
import { SellerApplicationStatus } from "../models/SellerApplication";
import { StoreStatus } from "../models/Store";
import { ProductStatus } from "../models/Product";

// Generate a unique store slug
const generateStoreSlug = (storeName: string, applicationId: string) => {
  const baseSlug = storeName
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

  return `${baseSlug}-${applicationId.slice(-8)}`;
};

// Approve Seller Application
export const approveSellerApplication = async (
  applicationId: string,
  adminId: string
) => {
  if (
    !mongoose.Types.ObjectId.isValid(applicationId) ||
    !mongoose.Types.ObjectId.isValid(adminId)
  ) {
    throw new Error("Invalid application or admin ID");
  }

  const session = await mongoose.startSession();

  try {
    let result: {
      application: unknown;
      store: unknown;
    } | null = null;

    await session.withTransaction(async () => {
      const application = await SellerApplication.findOne({
        _id: applicationId,
        status: "pending",
      }).session(session);

      if (!application) {
        throw new Error("Pending seller application not found");
      }

      const user = await User.findById(application.user).session(session);

      if (!user) {
        throw new Error("Applicant user not found");
      }

      if (!user.isActive || user.role !== "customer") {
        throw new Error("Applicant account is not eligible for approval");
      }

      const existingStore = await Store.findOne({
        owner: user._id,
      }).session(session);

      if (existingStore) {
        throw new Error("Applicant already has a store");
      }

      const slug = generateStoreSlug(
        application.storeName,
        application._id.toString()
      );

      const [store] = await Store.create(
        [
          {
            owner: user._id,
            application: application._id,
            storeName: application.storeName,
            slug,
            description: application.storeDescription,
            contactPhone: application.contactPhone,
            businessAddress: application.businessAddress,
            status: "active",
          },
        ],
        { session }
      );

      user.role = "seller";
      user.isActive = true;
      await user.save({ session });

      application.status = "approved";
      application.reviewedBy = new mongoose.Types.ObjectId(adminId);
      application.reviewedAt = new Date();
      application.rejectionReason = undefined;

      await application.save({ session });

      result = {
        application: {
          id: application._id,
          status: application.status,
          reviewedBy: application.reviewedBy,
          reviewedAt: application.reviewedAt,
        },
        store: {
          id: store._id,
          storeName: store.storeName,
          slug: store.slug,
          status: store.status,
        },
      };
    });

    if (!result) {
      throw new Error("Seller approval failed");
    }

    return result;
  } finally {
    await session.endSession();
  }
};

// Get Seller Applications for Admin
export const getSellerApplications = async (
  status?: SellerApplicationStatus,
  page: number = 1,
  limit: number = 10
) => {
  const filter: {
    status?: SellerApplicationStatus;
  } = {};

  if (status) {
    filter.status = status;
  }

  const skip = (page - 1) * limit;

  const [applications, total] = await Promise.all([
    SellerApplication.find(filter)
      .populate("user", "name email phone")
      .populate("reviewedBy", "name email")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),

    SellerApplication.countDocuments(filter),
  ]);

  return {
    applications,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
};

// Reject Seller Application
export const rejectSellerApplication = async (
  applicationId: string,
  adminId: string,
  rejectionReason: string
) => {
  if (
    !mongoose.Types.ObjectId.isValid(applicationId) ||
    !mongoose.Types.ObjectId.isValid(adminId)
  ) {
    throw new Error("Invalid application or admin ID");
  }

  const reason = rejectionReason.trim();

  if (!reason) {
    throw new Error("Rejection reason is required");
  }

  const application = await SellerApplication.findOne({
    _id: applicationId,
    status: "pending",
  });

  if (!application) {
    throw new Error("Pending seller application not found");
  }

  application.status = "rejected";
  application.reviewedBy = new mongoose.Types.ObjectId(adminId);
  application.reviewedAt = new Date();
  application.rejectionReason = reason;

  await application.save();

  return {
    id: application._id,
    status: application.status,
    rejectionReason: application.rejectionReason,
    reviewedBy: application.reviewedBy,
    reviewedAt: application.reviewedAt,
  };
};

// Get All Stores for Admin
export const getAllStores = async (
  status?: StoreStatus,
  page: number = 1,
  limit: number = 10
) => {
  const filter: {
    status?: StoreStatus;
  } = {};

  if (status) {
    filter.status = status;
  }

  const skip = (page - 1) * limit;

  const [stores, total] = await Promise.all([
    Store.find(filter)
      .populate("owner", "name email phone role isActive")
      .populate("application", "storeName status")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),

    Store.countDocuments(filter),
  ]);

  return {
    stores,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
};

// Suspend Store
export const suspendStore = async (storeId: string) => {
  if (!mongoose.Types.ObjectId.isValid(storeId)) {
    throw new Error("Invalid store ID");
  }

  const store = await Store.findById(storeId);

  if (!store) {
    throw new Error("Store not found");
  }

  if (store.status === "suspended") {
    throw new Error("Store is already suspended");
  }

  store.status = "suspended";
  await store.save();

  return {
    id: store._id,
    storeName: store.storeName,
    slug: store.slug,
    status: store.status,
  };
};

// Reactivate Store
export const reactivateStore = async (storeId: string) => {
  if (!mongoose.Types.ObjectId.isValid(storeId)) {
    throw new Error("Invalid store ID");
  }

  const store = await Store.findById(storeId);

  if (!store) {
    throw new Error("Store not found");
  }

  if (store.status === "active") {
    throw new Error("Store is already active");
  }

  store.status = "active";
  await store.save();

  return {
    id: store._id,
    storeName: store.storeName,
    slug: store.slug,
    status: store.status,
  };
};

// Admin: Get All Products with Search, Filters and Pagination
export const getAllAdminProducts = async (
  page: number = 1,
  limit: number = 10,
  search?: string,
  categoryId?: string,
  storeId?: string,
  status?: ProductStatus
) => {
  if (categoryId && !mongoose.Types.ObjectId.isValid(categoryId)) {
    throw new Error("Invalid category ID");
  }

  if (storeId && !mongoose.Types.ObjectId.isValid(storeId)) {
    throw new Error("Invalid store ID");
  }

  const filter: {
  name?: RegExp;
  category?: mongoose.Types.ObjectId;
  store?: mongoose.Types.ObjectId;
  status?: ProductStatus;
} = {};

  if (search?.trim()) {
  const escapedSearch = search
    .trim()
    .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

  filter.name = new RegExp(escapedSearch, "i");
}

  if (categoryId) {
    filter.category = new mongoose.Types.ObjectId(categoryId);
  }

  if (storeId) {
    filter.store = new mongoose.Types.ObjectId(storeId);
  }

  if (status) {
    filter.status = status;
  }

  const skip = (page - 1) * limit;

  const [products, total] = await Promise.all([
    Product.find(filter)
      .populate("category", "name slug isActive")
      .populate({
        path: "store",
        select: "storeName slug status owner",
        populate: {
          path: "owner",
          select: "name email",
        },
      })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),

    Product.countDocuments(filter),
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

// Admin: Get Product Details with Variants
export const getAdminProductById = async (productId: string) => {
  if (!mongoose.Types.ObjectId.isValid(productId)) {
    throw new Error("Invalid product ID");
  }

  const product = await Product.findById(productId)
    .populate("category", "name slug isActive")
    .populate({
      path: "store",
      select: "storeName slug status owner",
      populate: {
        path: "owner",
        select: "name email",
      },
    })
    .lean();

  if (!product) {
    throw new Error("Product not found");
  }

  const variants = await ProductVariant.find({
    product: product._id,
  })
    .sort({ createdAt: -1 })
    .lean();

  return {
    product,
    variants,
  };
};

// Admin: Publish or Unpublish Product
export const updateAdminProductStatus = async (
  productId: string,
  status: ProductStatus
) => {
  if (!mongoose.Types.ObjectId.isValid(productId)) {
    throw new Error("Invalid product ID");
  }

  const product = await Product.findById(productId);

  if (!product) {
    throw new Error("Product not found");
  }

  if (status === "published") {
    const store = await Store.findById(product.store);

    if (!store) {
      throw new Error("Store not found");
    }

    if (store.status !== "active") {
      throw new Error("Cannot publish a product from a suspended store");
    }

    const category = await Category.findOne({
      _id: product.category,
      isActive: true,
    });

    if (!category) {
      throw new Error("Product category is inactive");
    }

    const variantCount = await ProductVariant.countDocuments({
      product: product._id,
    });

    if (variantCount === 0) {
      throw new Error("Add at least one product variant before publishing");
    }
  }

  product.status = status;
  await product.save();

  return product;
};

// Admin: Delete Product and Its Variants
export const deleteAdminProduct = async (productId: string) => {
  if (!mongoose.Types.ObjectId.isValid(productId)) {
    throw new Error("Invalid product ID");
  }

  const product = await Product.findById(productId);

  if (!product) {
    throw new Error("Product not found");
  }

  const imagePublicId = product.imagePublicId;

  await ProductVariant.deleteMany({
    product: product._id,
  });

  await product.deleteOne();

  if (imagePublicId) {
    try {
      await cloudinary.uploader.destroy(imagePublicId);
    } catch {
      // Cloudinary cleanup failure must not undo database deletion.
    }
  }

  return {
    productId: product._id,
    message: "Product and its variants deleted successfully",
  };
};
