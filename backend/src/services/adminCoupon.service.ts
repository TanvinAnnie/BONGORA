
import { Types } from "mongoose";

import Coupon, {
  CouponDiscountType,
  CouponApplicability,
} from "../models/Coupon";

import CouponUsage from "../models/CouponUsage";
import Product from "../models/Product";

// Admin Coupon List Filters
interface AdminCouponFilters {
  page?: number;
  limit?: number;
  search?: string;
  isActive?: boolean;
  discountType?: CouponDiscountType;
}

// Validate Eligible Products
const validateEligibleProducts = async (
  applicability: CouponApplicability,
  eligibleProducts: string[]
) => {
  if (applicability === "all" && eligibleProducts.length > 0) {
    throw new Error(
      "Eligible products must be empty when applicability is all."
    );
  }

  if (
    applicability === "specific_products" &&
    eligibleProducts.length === 0
  ) {
    throw new Error(
      "At least one eligible product is required."
    );
  }

  if (eligibleProducts.length === 0) {
    return;
  }

  const uniqueProductIds = [...new Set(eligibleProducts)];

  if (uniqueProductIds.length !== eligibleProducts.length) {
    throw new Error(
      "Duplicate eligible product IDs are not allowed."
    );
  }

  const invalidId = uniqueProductIds.find(
    (id) => !Types.ObjectId.isValid(id)
  );

  if (invalidId) {
    throw new Error("Invalid eligible product ID.");
  }

  const existingProducts = await Product.countDocuments({
    _id: { $in: uniqueProductIds },
  });

  if (existingProducts !== uniqueProductIds.length) {
    throw new Error(
      "One or more eligible products do not exist."
    );
  }
};

// Validate Coupon Business Rules
const validateCouponRules = (data: {
  discountType: CouponDiscountType;
  discountValue: number;
  maxDiscountAmount?: number | null;
  applicability: CouponApplicability;
  eligibleProducts: string[];
  startsAt: Date;
  expiresAt: Date;
}) => {
  if (
    data.discountType === "percentage" &&
    data.discountValue > 100
  ) {
    throw new Error(
      "Percentage discount cannot exceed 100%."
    );
  }

  if (
    data.discountType === "fixed" &&
    data.maxDiscountAmount !== undefined &&
    data.maxDiscountAmount !== null
  ) {
    throw new Error(
      "Maximum discount cap is only applicable to percentage discounts."
    );
  }

  if (
    data.expiresAt.getTime() <= data.startsAt.getTime()
  ) {
    throw new Error(
      "Expiry date must be later than the start date."
    );
  }
};

// Get All Coupons for Admin
export const getAllAdminCoupons = async (
  filters: AdminCouponFilters = {}
) => {
  const page = Math.max(1, Math.floor(filters.page ?? 1));

  const limit = Math.min(
    100,
    Math.max(1, Math.floor(filters.limit ?? 10))
  );

  const skip = (page - 1) * limit;

  const query: {
    code?: { $regex: string; $options: string };
    isActive?: boolean;
    discountType?: CouponDiscountType;
  } = {};

  if (filters.search?.trim()) {
    query.code = {
      $regex: filters.search.trim(),
      $options: "i",
    };
  }

  if (filters.isActive !== undefined) {
    query.isActive = filters.isActive;
  }

  if (filters.discountType) {
    query.discountType = filters.discountType;
  }

  const [coupons, total] = await Promise.all([
    Coupon.find(query)
      .populate("createdBy", "name email")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),

    Coupon.countDocuments(query),
  ]);

  return {
    coupons,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      hasNextPage: page * limit < total,
      hasPreviousPage: page > 1,
    },
  };
};

// Get Specific Coupon Details for Admin
export const getAdminCouponById = async (
  couponId: string
) => {
  if (!Types.ObjectId.isValid(couponId)) {
    throw new Error("Invalid coupon ID.");
  }

  const coupon = await Coupon.findById(couponId)
    .populate("createdBy", "name email")
    .populate("eligibleProducts", "name price images");

  if (!coupon) {
    throw new Error("Coupon not found.");
  }

  const usageSummary = await CouponUsage.aggregate([
    {
      $match: {
        coupon: coupon._id,
      },
    },
    {
      $group: {
        _id: null,
        totalUsage: { $sum: 1 },
        totalDiscount: { $sum: "$discountAmount" },
      },
    },
  ]);

  return {
    coupon,
    usageSummary: usageSummary[0] ?? {
      totalUsage: 0,
      totalDiscount: 0,
    },
  };
};

// Create Coupon
export const createAdminCoupon = async (
  data: {
    code: string;
    description?: string;
    discountType: CouponDiscountType;
    discountValue: number;
    maxDiscountAmount?: number;
    minOrderAmount: number;
    applicability: CouponApplicability;
    eligibleProducts: string[];
    usageLimit: number;
    perUserLimit: number;
    startsAt: Date;
    expiresAt: Date;
    isActive: boolean;
  },
  adminId: string
) => {
  if (!Types.ObjectId.isValid(adminId)) {
    throw new Error("Invalid admin ID.");
  }

  validateCouponRules(data);

  await validateEligibleProducts(
    data.applicability,
    data.eligibleProducts
  );

  const coupon = await Coupon.create({
    ...data,
    code: data.code.trim().toUpperCase(),
    eligibleProducts: data.eligibleProducts.map(
      (id) => new Types.ObjectId(id)
    ),
    createdBy: new Types.ObjectId(adminId),
  });

  return coupon;
};

// Update Coupon
export const updateAdminCoupon = async (
  couponId: string,
  data: {
    code?: string;
    description?: string;
    discountType?: CouponDiscountType;
    discountValue?: number;
    maxDiscountAmount?: number | null;
    minOrderAmount?: number;
    applicability?: CouponApplicability;
    eligibleProducts?: string[];
    usageLimit?: number;
    perUserLimit?: number;
    startsAt?: Date;
    expiresAt?: Date;
    isActive?: boolean;
  }
) => {
  if (!Types.ObjectId.isValid(couponId)) {
    throw new Error("Invalid coupon ID.");
  }

  const coupon = await Coupon.findById(couponId);

  if (!coupon) {
    throw new Error("Coupon not found.");
  }

  const nextData = {
    discountType: data.discountType ?? coupon.discountType,
    discountValue: data.discountValue ?? coupon.discountValue,
    maxDiscountAmount:
      data.maxDiscountAmount === undefined
        ? coupon.maxDiscountAmount
        : data.maxDiscountAmount,
    applicability:
      data.applicability ?? coupon.applicability,
    eligibleProducts:
  data.eligibleProducts ??
  (coupon.eligibleProducts as Types.ObjectId[]).map(
    (id: Types.ObjectId) => id.toString()
  ),
    startsAt: data.startsAt ?? coupon.startsAt,
    expiresAt: data.expiresAt ?? coupon.expiresAt,
  };

  validateCouponRules(nextData);

  await validateEligibleProducts(
    nextData.applicability,
    nextData.eligibleProducts
  );

  // Do not allow reducing the limit below existing usage.
  if (
    data.usageLimit !== undefined &&
    data.usageLimit < coupon.usageCount
  ) {
    throw new Error(
      "Usage limit cannot be lower than the existing usage count."
    );
  }

  if (data.code !== undefined) {
    coupon.code = data.code.trim().toUpperCase();
  }

  if (data.description !== undefined) {
    coupon.description = data.description;
  }

  coupon.discountType = nextData.discountType;
  coupon.discountValue = nextData.discountValue;

  if (nextData.maxDiscountAmount === null) {
    coupon.maxDiscountAmount = undefined;
  } else if (nextData.maxDiscountAmount !== undefined) {
    coupon.maxDiscountAmount = nextData.maxDiscountAmount;
  }

  coupon.minOrderAmount =
    data.minOrderAmount ?? coupon.minOrderAmount;

  coupon.applicability = nextData.applicability;

//  coupon.eligibleProducts =
  nextData.eligibleProducts.map(
    (id: string) => new Types.ObjectId(id)
  );

  coupon.usageLimit = data.usageLimit ?? coupon.usageLimit;
  coupon.perUserLimit =
    data.perUserLimit ?? coupon.perUserLimit;

  coupon.startsAt = nextData.startsAt;
  coupon.expiresAt = nextData.expiresAt;

  if (data.isActive !== undefined) {
    coupon.isActive = data.isActive;
  }

  await coupon.save();

  return coupon;
};

// Delete Unused Coupon
export const deleteAdminCoupon = async (
  couponId: string
) => {
  if (!Types.ObjectId.isValid(couponId)) {
    throw new Error("Invalid coupon ID.");
  }

  const coupon = await Coupon.findById(couponId);

  if (!coupon) {
    throw new Error("Coupon not found.");
  }

  const existingUsage = await CouponUsage.exists({
    coupon: coupon._id,
  });

  if (existingUsage || coupon.usageCount > 0) {
    throw new Error(
      "This coupon has already been used and cannot be deleted. Deactivate it instead."
    );
  }

  await Coupon.deleteOne({
    _id: coupon._id,
    usageCount: 0,
  });

  return {
    message: "Coupon deleted successfully.",
  };
};
