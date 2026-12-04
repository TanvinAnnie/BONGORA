
import mongoose, { Types } from "mongoose";

import Review, { ReviewStatus } from "../models/Review";
import Product from "../models/Product";

interface AdminReviewFilters {
  page?: number;
  limit?: number;
  status?: ReviewStatus;
  productId?: string;
  customerId?: string;
}

interface ModerateReviewInput {
  status: "approved" | "rejected";
  moderationNote?: string;
}

const getPagination = (filters: AdminReviewFilters) => {
  const page = Math.max(1, Math.floor(filters.page ?? 1));

  const limit = Math.min(
    100,
    Math.max(1, Math.floor(filters.limit ?? 10)),
  );

  return {
    page,
    limit,
    skip: (page - 1) * limit,
  };
};

// Get All Reviews for Admin
export const getAllAdminReviews = async (
  filters: AdminReviewFilters = {},
) => {
  const { page, limit, skip } = getPagination(filters);

  const query: {
    status?: ReviewStatus;
    product?: Types.ObjectId;
    customer?: Types.ObjectId;
  } = {};

  if (filters.status) {
    query.status = filters.status;
  }

  if (filters.productId) {
    if (!Types.ObjectId.isValid(filters.productId)) {
      throw new Error("Invalid product ID.");
    }

    query.product = new Types.ObjectId(filters.productId);
  }

  if (filters.customerId) {
    if (!Types.ObjectId.isValid(filters.customerId)) {
      throw new Error("Invalid customer ID.");
    }

    query.customer = new Types.ObjectId(filters.customerId);
  }

  const [reviews, totalReviews] = await Promise.all([
    Review.find(query)
      .populate("customer", "name email")
      .populate("product", "name image price averageRating reviewCount")
      .populate("sellerOrder", "status order")
      .populate("moderatedBy", "name email")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),

    Review.countDocuments(query),
  ]);

  return {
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

// Get Specific Review Details for Admin
export const getAdminReviewById = async (
  reviewId: string,
) => {
  if (!Types.ObjectId.isValid(reviewId)) {
    throw new Error("Invalid review ID.");
  }

  const review = await Review.findById(reviewId)
    .populate("customer", "name email")
    .populate("product", "name image price averageRating reviewCount")
    .populate("sellerOrder", "status order items")
    .populate("moderatedBy", "name email")
    .lean();
if (!review) {
  const error = new Error("Review not found.");
  Object.assign(error, { statusCode: 404 });
  throw error;
}
  return review;
};

// Recalculate Product Rating from Approved Reviews
const recalculateProductRating = async (
  productId: Types.ObjectId,
  session: mongoose.ClientSession,
) => {
  const result = await Review.aggregate<{
    averageRating: number;
    reviewCount: number;
  }>([
    {
      $match: {
        product: productId,
        status: "approved",
      },
    },
    {
      $group: {
        _id: null,
        averageRating: { $avg: "$rating" },
        reviewCount: { $sum: 1 },
      },
    },
  ]).session(session);

  const averageRating = result[0]
    ? Math.round(result[0].averageRating * 100) / 100
    : 0;

  const reviewCount = result[0]?.reviewCount ?? 0;

  const updatedProduct = await Product.findByIdAndUpdate(
    productId,
    {
      $set: {
        averageRating,
        reviewCount,
      },
    },
    {
      new: true,
      session,
      runValidators: true,
    },
  );

  if (!updatedProduct) {
  const error = new Error(
    "Product not found while updating review rating.",
  );

  Object.assign(error, { statusCode: 404 });
  throw error;
}

  return {
    averageRating,
    reviewCount,
  };
};

// Approve or Reject Review
export const moderateAdminReview = async (
  reviewId: string,
  adminId: string,
  data: ModerateReviewInput,
) => {
  if (
    !Types.ObjectId.isValid(reviewId) ||
    !Types.ObjectId.isValid(adminId)
  ) {
    throw new Error("Invalid review or admin ID.");
  }

  const session = await mongoose.startSession();

  let result: {
    review: unknown;
    productRating: {
      averageRating: number;
      reviewCount: number;
    };
  } | null = null;

  try {
    await session.withTransaction(async () => {
      const review = await Review.findById(reviewId).session(session);

      if (!review) {
  const error = new Error("Review not found.");
  Object.assign(error, { statusCode: 404 });
  throw error;
}
      const previousStatus = review.status;

      review.status = data.status;
      review.moderatedBy = new Types.ObjectId(adminId);
      review.moderatedAt = new Date();
      review.moderationNote = data.moderationNote?.trim();

      await review.save({ session });

      const productRating = await recalculateProductRating(
        review.product,
        session,
      );

      result = {
        review: review.toObject(),
        productRating,
      };

      // Recalculate even for repeated moderation actions.
      // This keeps Product summary synchronized with approved reviews.
      void previousStatus;
    });

    if (!result) {
      throw new Error("Unable to moderate review.");
    }

    return result;
  } finally {
    await session.endSession();
  }
};
