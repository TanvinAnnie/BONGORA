
import type { Response } from "express";

import type { AuthRequest } from "../middlewares/auth.middleware";

import {
  createCustomerReview,
  getCustomerReviews,
  getCustomerReviewById,
} from "../services/review.service";

const getErrorStatusCode = (error: unknown): number => {
  if (
    error &&
    typeof error === "object" &&
    "statusCode" in error &&
    typeof error.statusCode === "number"
  ) {
    return error.statusCode;
  }

  const message =
    error instanceof Error ? error.message : "";

  if (message.startsWith("Invalid")) {
    return 400;
  }

  if (message === "Review not found") {
    return 404;
  }

  return 500;
};

// Create Customer Review
export const createCustomerReviewController = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const customerId = req.user?.id;

    if (!customerId) {
      res.status(401).json({
        success: false,
        message: "Authentication required",
      });
      return;
    }

    const review = await createCustomerReview(
      customerId,
      req.body,
    );

    res.status(201).json({
      success: true,
      message: "Review submitted successfully. Awaiting moderation.",
      data: review,
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Unable to submit review";

    res.status(getErrorStatusCode(error)).json({
      success: false,
      message,
    });
  }
};

// Get Customer Reviews
export const getCustomerReviewsController = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const customerId = req.user?.id;

    if (!customerId) {
      res.status(401).json({
        success: false,
        message: "Authentication required",
      });
      return;
    }

    const page = Number(req.query.page);
    const limit = Number(req.query.limit);

    const result = await getCustomerReviews(customerId, {
      page: Number.isFinite(page) ? page : undefined,
      limit: Number.isFinite(limit) ? limit : undefined,
    });

    res.status(200).json({
      success: true,
      message: "Customer reviews retrieved successfully",
      data: result,
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Unable to retrieve customer reviews";

    res.status(getErrorStatusCode(error)).json({
      success: false,
      message,
    });
  }
};

// Get Customer Review by ID
export const getCustomerReviewByIdController = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const customerId = req.user?.id;
    const reviewId = req.params.reviewId;

    if (!customerId) {
      res.status(401).json({
        success: false,
        message: "Authentication required",
      });
      return;
    }

    if (typeof reviewId !== "string" || !reviewId.trim()) {
      res.status(400).json({
        success: false,
        message: "Invalid review ID",
      });
      return;
    }

    const review = await getCustomerReviewById(
      customerId,
      reviewId,
    );

    res.status(200).json({
      success: true,
      message: "Review retrieved successfully",
      data: review,
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Unable to retrieve review";

    res.status(getErrorStatusCode(error)).json({
      success: false,
      message,
    });
  }
};
