
import Store from "../models/Store";
import Product from "../models/Product";
import Category from "../models/Category";

interface PublicStoreListFilters {
  search?: string;
  page?: number;
  limit?: number;
}

export const getPublicStores = async (
  filters: PublicStoreListFilters = {}
) => {
  const page = filters.page ?? 1;
  const limit = filters.limit ?? 12;

  if (!Number.isInteger(page) || page < 1) {
    throw new Error("Invalid page number");
  }

  if (!Number.isInteger(limit) || limit < 1 || limit > 50) {
    throw new Error("Invalid limit");
  }

  const query: Record<string, unknown> = { status: "active" };

  if (filters.search?.trim()) {
    const escaped = filters.search
      .trim()
      .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    query.storeName = new RegExp(escaped, "i");
  }

  const [stores, total] = await Promise.all([
    Store.find(query)
      .select("storeName slug description logo banner businessAddress createdAt")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Store.countDocuments(query),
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

interface PublicStoreFilters {
  page?: number;
  limit?: number;
}

export const getPublicStoreBySlug = async (
  storeSlug: string,
  filters: PublicStoreFilters = {}
) => {
  const page = filters.page ?? 1;
  const limit = filters.limit ?? 12;

  if (!Number.isInteger(page) || page < 1) {
    throw new Error("Invalid page number");
  }

  if (!Number.isInteger(limit) || limit < 1 || limit > 50) {
    throw new Error("Invalid limit");
  }

  const store = await Store.findOne({
    slug: storeSlug.toLowerCase().trim(),
    status: "active",
  })
    .select(
      "storeName slug description logo banner businessAddress createdAt"
    )
    .lean();

  if (!store) {
    throw new Error("Store not found");
  }

  const activeCategoryIds = await Category.distinct("_id", {
    isActive: true,
  });

  const total = await Product.countDocuments()
    .where("store")
    .equals(store._id)
    .where("status")
    .equals("published")
    .where("category")
    .in(activeCategoryIds);

  const products = await Product.find()
    .where("store")
    .equals(store._id)
    .where("status")
    .equals("published")
    .where("category")
    .in(activeCategoryIds)
    .select("name description price image category createdAt")
    .populate("category", "name slug")
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit)
    .lean();

  return {
    store,
    products,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
};
