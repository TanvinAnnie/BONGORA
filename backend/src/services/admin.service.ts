
import mongoose from "mongoose";
import SellerApplication from "../models/SellerApplication";
import Store from "../models/Store";
import User, { UserRole } from "../models/User";
import Product from "../models/Product";
import ProductVariant from "../models/ProductVariant";
import Category from "../models/Category";
import Order from "../models/Order";
import SellerOrder from "../models/SellerOrder";
import cloudinary from "../config/cloudinary";
import { createNotification } from "./notification.service";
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
    let applicantId = "";
    let approvedStoreName = "";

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

      applicantId = user._id.toString();
      approvedStoreName = store.storeName;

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

    if (applicantId) {
      try {
        await createNotification({
          recipient: applicantId,
          recipientRole: "seller",
          notificationType: "seller_application_approved",
          title: "Seller Application Approved",
          message: `Congratulations! Your seller application for "${approvedStoreName}" has been approved.`,
          relatedSellerApplication: applicationId,
        });
      } catch (notificationError) {
        console.error(
          "Failed to create seller approval notification:",
          notificationError
        );
      }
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

  try {
    await createNotification({
      recipient: application.user.toString(),
      recipientRole: "customer",
      notificationType: "seller_application_rejected",
      title: "Seller Application Rejected",
      message: `Your seller application for "${application.storeName}" was rejected. Reason: ${reason}`,
      relatedSellerApplication: application._id.toString(),
    });
  } catch (notificationError) {
    console.error(
      "Failed to create seller rejection notification:",
      notificationError
    );
  }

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

// Get Store Details for Admin
export const getStoreByIdForAdmin = async (storeId: string) => {
  if (!mongoose.Types.ObjectId.isValid(storeId)) {
    throw new Error("Invalid store ID");
  }

  const store = await Store.findById(storeId)
    .populate("owner", "name email phone role isActive")
    .populate("application", "storeName status reviewedAt createdAt")
    .lean();

  if (!store) {
    throw new Error("Store not found");
  }

  const [totalProducts, publishedProducts] = await Promise.all([
    Product.countDocuments({ store: store._id }),
    Product.countDocuments({ store: store._id, status: "published" }),
  ]);

  return {
    store,
    stats: {
      totalProducts,
      publishedProducts,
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

// Admin: Dashboard Analytics Summary
export const getAdminDashboardSummary = async () => {
  const [
    userStats,
    storeStats,
    applicationStats,
    productStats,
    orderStats,
    recentOrders,
  ] = await Promise.all([
    User.aggregate([
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          customers: {
            $sum: { $cond: [{ $eq: ["$role", "customer"] }, 1, 0] },
          },
          sellers: {
            $sum: { $cond: [{ $eq: ["$role", "seller"] }, 1, 0] },
          },
          admins: {
            $sum: { $cond: [{ $eq: ["$role", "admin"] }, 1, 0] },
          },
          active: {
            $sum: { $cond: ["$isActive", 1, 0] },
          },
          inactive: {
            $sum: { $cond: ["$isActive", 0, 1] },
          },
        },
      },
    ]),
    Store.aggregate([
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          active: {
            $sum: { $cond: [{ $eq: ["$status", "active"] }, 1, 0] },
          },
          suspended: {
            $sum: { $cond: [{ $eq: ["$status", "suspended"] }, 1, 0] },
          },
        },
      },
    ]),
    SellerApplication.aggregate([
      {
        $group: {
          _id: null,
          pending: {
            $sum: { $cond: [{ $eq: ["$status", "pending"] }, 1, 0] },
          },
          approved: {
            $sum: { $cond: [{ $eq: ["$status", "approved"] }, 1, 0] },
          },
          rejected: {
            $sum: { $cond: [{ $eq: ["$status", "rejected"] }, 1, 0] },
          },
        },
      },
    ]),
    Product.aggregate([
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          published: {
            $sum: { $cond: [{ $eq: ["$status", "published"] }, 1, 0] },
          },
          draft: {
            $sum: { $cond: [{ $eq: ["$status", "draft"] }, 1, 0] },
          },
        },
      },
    ]),
    Order.aggregate([
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          pending: {
            $sum: { $cond: [{ $eq: ["$status", "pending"] }, 1, 0] },
          },
          delivered: {
            $sum: { $cond: [{ $eq: ["$status", "delivered"] }, 1, 0] },
          },
          cancelled: {
            $sum: { $cond: [{ $eq: ["$status", "cancelled"] }, 1, 0] },
          },
          totalSales: {
            $sum: {
              $cond: [
                { $ne: ["$status", "cancelled"] },
                "$grandTotal",
                0,
              ],
            },
          },
          paidRevenue: {
            $sum: {
              $cond: [
                { $eq: ["$paymentStatus", "paid"] },
                "$grandTotal",
                0,
              ],
            },
          },
        },
      },
    ]),
    Order.find()
      .populate("customer", "name email")
      .select("orderNumber grandTotal status paymentStatus paymentMethod createdAt")
      .sort({ createdAt: -1 })
      .limit(5)
      .lean(),
  ]);

  return {
    users: userStats[0] ?? {
      total: 0,
      customers: 0,
      sellers: 0,
      admins: 0,
      active: 0,
      inactive: 0,
    },
    stores: storeStats[0] ?? {
      total: 0,
      active: 0,
      suspended: 0,
    },
    sellerApplications: applicationStats[0] ?? {
      pending: 0,
      approved: 0,
      rejected: 0,
    },
    products: productStats[0] ?? {
      total: 0,
      published: 0,
      draft: 0,
    },
    orders: orderStats[0] ?? {
      total: 0,
      pending: 0,
      delivered: 0,
      cancelled: 0,
      totalSales: 0,
      paidRevenue: 0,
    },
    recentOrders,
  };
};

// Admin: Get All Users with Search, Filters & Pagination
export const getAllUsers = async (
  page: number = 1,
  limit: number = 10,
  search?: string,
  role?: UserRole,
  isActive?: boolean
) => {
  const filter: Record<string, unknown> = {};

  if (search?.trim()) {
    const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(escaped, "i");
    filter.$or = [{ name: regex }, { email: regex }, { phone: regex }];
  }

  if (role) {
    filter.role = role;
  }

  if (isActive !== undefined) {
    filter.isActive = isActive;
  }

  const skip = (page - 1) * limit;

  const [users, total] = await Promise.all([
    User.find(filter)
      .select("name email phone role isActive createdAt updatedAt")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    User.countDocuments(filter),
  ]);

  return {
    users,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
};

// Admin: Update User Active Status
export const updateUserStatus = async (
  targetUserId: string,
  adminId: string,
  isActive: boolean
) => {
  if (!mongoose.Types.ObjectId.isValid(targetUserId)) {
    throw new Error("Invalid user ID");
  }

  if (targetUserId === adminId) {
    throw new Error("You cannot change your own active status");
  }

  const user = await User.findById(targetUserId);

  if (!user) {
    throw new Error("User not found");
  }

  user.isActive = isActive;
  await user.save();

  return {
    id: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    isActive: user.isActive,
  };
};

// Admin: Update User Role
export const updateUserRole = async (
  targetUserId: string,
  adminId: string,
  role: UserRole
) => {
  if (!mongoose.Types.ObjectId.isValid(targetUserId)) {
    throw new Error("Invalid user ID");
  }

  if (targetUserId === adminId) {
    throw new Error("You cannot change your own role");
  }

  const user = await User.findById(targetUserId);

  if (!user) {
    throw new Error("User not found");
  }

  user.role = role;
  await user.save();

  return {
    id: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    isActive: user.isActive,
  };
};

// Helper: Compute Date Boundaries for Daily, Weekly (7d), Monthly, Yearly Analytics
const getRevenueDateBoundaries = () => {
  const now = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfWeek = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() - 6
  );
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const startOfYear = new Date(now.getFullYear(), 0, 1);

  return { startOfDay, startOfWeek, startOfMonth, startOfYear };
};

// Admin: Get Store-Wise Daily, Weekly, Monthly & Yearly Revenue Analytics
export const getStoreRevenueAnalytics = async (
  search?: string,
  status?: StoreStatus
) => {
  const storeFilter: Record<string, unknown> = {};

  if (search?.trim()) {
    const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    storeFilter.storeName = new RegExp(escaped, "i");
  }

  if (status) {
    storeFilter.status = status;
  }

  const stores = await Store.find(storeFilter)
    .populate("owner", "name email")
    .select("storeName slug status deliveryCharge owner createdAt")
    .lean();

  const storeIds = stores.map((s) => s._id);
  const { startOfDay, startOfWeek, startOfMonth, startOfYear } =
    getRevenueDateBoundaries();

  const aggregated =
    storeIds.length === 0
      ? []
      : await SellerOrder.aggregate([
          { $match: { store: { $in: storeIds } } },
          {
            $lookup: {
              from: "orders",
              localField: "order",
              foreignField: "_id",
              as: "parentOrder",
            },
          },
          {
            $unwind: {
              path: "$parentOrder",
              preserveNullAndEmptyArrays: true,
            },
          },
          {
            $addFields: {
              isEligibleSale: {
                $not: [{ $in: ["$status", ["cancelled", "returned"]] }],
              },
              isPaidSale: {
                $and: [
                  { $not: [{ $in: ["$status", ["cancelled", "returned"]] }] },
                  { $eq: ["$parentOrder.paymentStatus", "paid"] },
                ],
              },
              itemsQty: {
                $sum: "$items.quantity",
              },
            },
          },
          {
            $group: {
              _id: "$store",
              totalOrders: { $sum: 1 },
              deliveredOrders: {
                $sum: { $cond: [{ $eq: ["$status", "delivered"] }, 1, 0] },
              },
              pendingOrders: {
                $sum: {
                  $cond: [
                    {
                      $in: [
                        "$status",
                        ["pending", "confirmed", "processing", "shipped"],
                      ],
                    },
                    1,
                    0,
                  ],
                },
              },
              cancelledOrders: {
                $sum: { $cond: [{ $eq: ["$status", "cancelled"] }, 1, 0] },
              },
              returnedOrders: {
                $sum: { $cond: [{ $eq: ["$status", "returned"] }, 1, 0] },
              },
              totalItemsSold: {
                $sum: { $cond: ["$isEligibleSale", "$itemsQty", 0] },
              },
              dailyRevenue: {
                $sum: {
                  $cond: [
                    {
                      $and: [
                        "$isEligibleSale",
                        { $gte: ["$createdAt", startOfDay] },
                      ],
                    },
                    "$totalAmount",
                    0,
                  ],
                },
              },
              weeklyRevenue: {
                $sum: {
                  $cond: [
                    {
                      $and: [
                        "$isEligibleSale",
                        { $gte: ["$createdAt", startOfWeek] },
                      ],
                    },
                    "$totalAmount",
                    0,
                  ],
                },
              },
              monthlyRevenue: {
                $sum: {
                  $cond: [
                    {
                      $and: [
                        "$isEligibleSale",
                        { $gte: ["$createdAt", startOfMonth] },
                      ],
                    },
                    "$totalAmount",
                    0,
                  ],
                },
              },
              yearlyRevenue: {
                $sum: {
                  $cond: [
                    {
                      $and: [
                        "$isEligibleSale",
                        { $gte: ["$createdAt", startOfYear] },
                      ],
                    },
                    "$totalAmount",
                    0,
                  ],
                },
              },
              allTimeRevenue: {
                $sum: { $cond: ["$isEligibleSale", "$totalAmount", 0] },
              },
              dailyPaidRevenue: {
                $sum: {
                  $cond: [
                    {
                      $and: [
                        "$isPaidSale",
                        { $gte: ["$createdAt", startOfDay] },
                      ],
                    },
                    "$totalAmount",
                    0,
                  ],
                },
              },
              weeklyPaidRevenue: {
                $sum: {
                  $cond: [
                    {
                      $and: [
                        "$isPaidSale",
                        { $gte: ["$createdAt", startOfWeek] },
                      ],
                    },
                    "$totalAmount",
                    0,
                  ],
                },
              },
              monthlyPaidRevenue: {
                $sum: {
                  $cond: [
                    {
                      $and: [
                        "$isPaidSale",
                        { $gte: ["$createdAt", startOfMonth] },
                      ],
                    },
                    "$totalAmount",
                    0,
                  ],
                },
              },
              yearlyPaidRevenue: {
                $sum: {
                  $cond: [
                    {
                      $and: [
                        "$isPaidSale",
                        { $gte: ["$createdAt", startOfYear] },
                      ],
                    },
                    "$totalAmount",
                    0,
                  ],
                },
              },
              allTimePaidRevenue: {
                $sum: { $cond: ["$isPaidSale", "$totalAmount", 0] },
              },
            },
          },
        ]);

  const statsByStore = new Map(
    aggregated.map((row) => [row._id.toString(), row])
  );

  const storeRevenues = stores
    .map((store) => {
      const stats = statsByStore.get(store._id.toString());
      return {
        storeId: store._id.toString(),
        storeName: store.storeName,
        slug: store.slug,
        status: store.status,
        deliveryCharge: store.deliveryCharge,
        owner: store.owner,
        totalOrders: stats?.totalOrders ?? 0,
        deliveredOrders: stats?.deliveredOrders ?? 0,
        pendingOrders: stats?.pendingOrders ?? 0,
        cancelledOrders: stats?.cancelledOrders ?? 0,
        returnedOrders: stats?.returnedOrders ?? 0,
        totalItemsSold: stats?.totalItemsSold ?? 0,
        dailyRevenue: stats?.dailyRevenue ?? 0,
        weeklyRevenue: stats?.weeklyRevenue ?? 0,
        monthlyRevenue: stats?.monthlyRevenue ?? 0,
        yearlyRevenue: stats?.yearlyRevenue ?? 0,
        allTimeRevenue: stats?.allTimeRevenue ?? 0,
        dailyPaidRevenue: stats?.dailyPaidRevenue ?? 0,
        weeklyPaidRevenue: stats?.weeklyPaidRevenue ?? 0,
        monthlyPaidRevenue: stats?.monthlyPaidRevenue ?? 0,
        yearlyPaidRevenue: stats?.yearlyPaidRevenue ?? 0,
        allTimePaidRevenue: stats?.allTimePaidRevenue ?? 0,
      };
    })
    .sort((a, b) => b.allTimeRevenue - a.allTimeRevenue);

  const totals = storeRevenues.reduce(
    (acc, item) => ({
      dailyRevenue: acc.dailyRevenue + item.dailyRevenue,
      weeklyRevenue: acc.weeklyRevenue + item.weeklyRevenue,
      monthlyRevenue: acc.monthlyRevenue + item.monthlyRevenue,
      yearlyRevenue: acc.yearlyRevenue + item.yearlyRevenue,
      allTimeRevenue: acc.allTimeRevenue + item.allTimeRevenue,
      allTimePaidRevenue: acc.allTimePaidRevenue + item.allTimePaidRevenue,
      totalOrders: acc.totalOrders + item.totalOrders,
    }),
    {
      dailyRevenue: 0,
      weeklyRevenue: 0,
      monthlyRevenue: 0,
      yearlyRevenue: 0,
      allTimeRevenue: 0,
      allTimePaidRevenue: 0,
      totalOrders: 0,
    }
  );

  return {
    stores: storeRevenues,
    totals,
  };
};

// Admin: Get Single Store Revenue & Sales Details
export const getStoreRevenueDetails = async (storeId: string) => {
  if (!mongoose.Types.ObjectId.isValid(storeId)) {
    throw new Error("Invalid store ID");
  }

  const store = await Store.findById(storeId)
    .populate("owner", "name email phone")
    .lean();

  if (!store) {
    throw new Error("Store not found");
  }

  const { startOfDay, startOfWeek, startOfMonth, startOfYear } =
    getRevenueDateBoundaries();

  const [summaryRows, recentOrders] = await Promise.all([
    SellerOrder.aggregate([
      { $match: { store: store._id } },
      {
        $lookup: {
          from: "orders",
          localField: "order",
          foreignField: "_id",
          as: "parentOrder",
        },
      },
      {
        $unwind: {
          path: "$parentOrder",
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $addFields: {
          isEligibleSale: {
            $not: [{ $in: ["$status", ["cancelled", "returned"]] }],
          },
          isPaidSale: {
            $and: [
              { $not: [{ $in: ["$status", ["cancelled", "returned"]] }] },
              { $eq: ["$parentOrder.paymentStatus", "paid"] },
            ],
          },
        },
      },
      {
        $group: {
          _id: null,
          totalOrders: { $sum: 1 },
          deliveredOrders: {
            $sum: { $cond: [{ $eq: ["$status", "delivered"] }, 1, 0] },
          },
          cancelledOrders: {
            $sum: { $cond: [{ $eq: ["$status", "cancelled"] }, 1, 0] },
          },
          returnedOrders: {
            $sum: { $cond: [{ $eq: ["$status", "returned"] }, 1, 0] },
          },
          totalSubtotal: {
            $sum: { $cond: ["$isEligibleSale", "$subtotal", 0] },
          },
          totalDeliveryCharge: {
            $sum: { $cond: ["$isEligibleSale", "$deliveryCharge", 0] },
          },
          totalDiscount: {
            $sum: { $cond: ["$isEligibleSale", "$discountAmount", 0] },
          },
          dailyRevenue: {
            $sum: {
              $cond: [
                {
                  $and: [
                    "$isEligibleSale",
                    { $gte: ["$createdAt", startOfDay] },
                  ],
                },
                "$totalAmount",
                0,
              ],
            },
          },
          weeklyRevenue: {
            $sum: {
              $cond: [
                {
                  $and: [
                    "$isEligibleSale",
                    { $gte: ["$createdAt", startOfWeek] },
                  ],
                },
                "$totalAmount",
                0,
              ],
            },
          },
          monthlyRevenue: {
            $sum: {
              $cond: [
                {
                  $and: [
                    "$isEligibleSale",
                    { $gte: ["$createdAt", startOfMonth] },
                  ],
                },
                "$totalAmount",
                0,
              ],
            },
          },
          yearlyRevenue: {
            $sum: {
              $cond: [
                {
                  $and: [
                    "$isEligibleSale",
                    { $gte: ["$createdAt", startOfYear] },
                  ],
                },
                "$totalAmount",
                0,
              ],
            },
          },
          allTimeRevenue: {
            $sum: { $cond: ["$isEligibleSale", "$totalAmount", 0] },
          },
          allTimePaidRevenue: {
            $sum: { $cond: ["$isPaidSale", "$totalAmount", 0] },
          },
        },
      },
    ]),
    SellerOrder.find({ store: store._id })
      .populate("order", "orderNumber paymentStatus paymentMethod")
      .populate("customer", "name email")
      .select("items subtotal deliveryCharge discountAmount totalAmount status createdAt")
      .sort({ createdAt: -1 })
      .limit(15)
      .lean(),
  ]);

  const summary = summaryRows[0] ?? {
    totalOrders: 0,
    deliveredOrders: 0,
    cancelledOrders: 0,
    returnedOrders: 0,
    totalSubtotal: 0,
    totalDeliveryCharge: 0,
    totalDiscount: 0,
    dailyRevenue: 0,
    weeklyRevenue: 0,
    monthlyRevenue: 0,
    yearlyRevenue: 0,
    allTimeRevenue: 0,
    allTimePaidRevenue: 0,
  };

  return {
    store,
    summary,
    recentOrders,
  };
};
