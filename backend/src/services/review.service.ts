
import mongoose from "mongoose";

import Review from "../models/Review";
import SellerOrder from "../models/SellerOrder";

interface CreateReviewInput {
  productId: string;
  sellerOrderId: string;
  rating: number;
  comment: string;
}

interface ReviewQueryOptions {
  page?: number;
  limit?: number;
}

const getPagination = (options: ReviewQueryOptions) => {
  const page = Math.max(1, Number(options.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(options.limit) || 10));

  return {
    page,
    limit,
    skip: (page - 1) * limit,
  };
};

// Create Customer Review
export const createCustomerReview = async (
  customerId: string,
  data: CreateReviewInput,
) => {
  if (
    !mongoose.Types.ObjectId.isValid(customerId) ||
    !mongoose.Types.ObjectId.isValid(data.productId) ||
    !mongoose.Types.ObjectId.isValid(data.sellerOrderId)
  ) {
    throw new Error("Invalid customer, product, or seller order ID");
  }

  const customerObjectId = new mongoose.Types.ObjectId(customerId);
  const productObjectId = new mongoose.Types.ObjectId(data.productId);
  const sellerOrderObjectId = new mongoose.Types.ObjectId(
    data.sellerOrderId,
  );

  const sellerOrder = await SellerOrder.findOne({
    _id: sellerOrderObjectId,
    customer: customerObjectId,
    status: "delivered",
    "items.product": productObjectId,
  }).select("_id customer items status");

 if (!sellerOrder) {
  const error = new Error(
    "Review is allowed only for products from your delivered orders.",
  );

  Object.assign(error, { statusCode: 403 });
  throw error;
}

  const existingReview = await Review.findOne({
    customer: customerObjectId,
    product: productObjectId,
  }).select("_id");

  if (existingReview) {
    const error = new Error("You have already reviewed this product.");
    Object.assign(error, { statusCode: 409 });
    throw error;
  }

  try {
    const review = await Review.create({
      customer: customerObjectId,
      product: productObjectId,
      sellerOrder: sellerOrderObjectId,
      rating: data.rating,
      comment: data.comment.trim(),
      status: "pending",
    });

    return review;
  } catch (error) {
    if (
      error instanceof mongoose.mongo.MongoServerError &&
      error.code === 11000
    ) {
      const duplicateError = new Error(
        "You have already reviewed this product.",
      );

      Object.assign(duplicateError, { statusCode: 409 });
      throw duplicateError;
    }

    throw error;
  }
};

// Get Customer Reviews
export const getCustomerReviews = async (
  customerId: string,
  options: ReviewQueryOptions = {},
) => {
  if (!mongoose.Types.ObjectId.isValid(customerId)) {
    throw new Error("Invalid customer ID");
  }

  const { page, limit, skip } = getPagination(options);

  const filter = { customer: customerId };

  const [reviews, totalReviews] = await Promise.all([
    Review.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate({
        path: "product",
        select: "name image price status",
      })
      .populate({
        path: "sellerOrder",
        select: "status order",
      })
      .lean(),

    Review.countDocuments(filter),
  ]);

  return {
    reviews,
    pagination: {
      currentPage: page,
      totalPages: Math.ceil(totalReviews / limit),
      totalReviews,
      limit,
      hasNextPage: page * limit < totalReviews,
      hasPreviousPage: page > 1,
    },
  };
};

// Get Customer Review by ID
export const getCustomerReviewById = async (
  customerId: string,
  reviewId: string,
) => {
  if (
    !mongoose.Types.ObjectId.isValid(customerId) ||
    !mongoose.Types.ObjectId.isValid(reviewId)
  ) {
    throw new Error("Invalid customer or review ID");
  }

  const review = await Review.findOne({
    _id: reviewId,
    customer: customerId,
  })
    .populate({
      path: "product",
      select: "name image price status",
    })
    .populate({
      path: "sellerOrder",
      select: "status order",
    })
    .lean();

  if (!review) {
  const error = new Error("Review not found");
  Object.assign(error, { statusCode: 404 });
  throw error;
}

  return review;
};
