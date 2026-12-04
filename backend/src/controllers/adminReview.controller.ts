
import type { Response, NextFunction } from "express";

import type { AuthRequest } from "../middlewares/auth.middleware";

import {
  getAllAdminReviews,
  getAdminReviewById,
  moderateAdminReview,
} from "../services/adminReview.service";

import type { ReviewStatus } from "../models/Review";

// Safely Read Review ID
const getReviewId = (req: AuthRequest): string => {
  const reviewId = req.params.reviewId;

  if (typeof reviewId !== "string" || !reviewId.trim()) {
    throw new Error("Invalid review ID.");
  }

  return reviewId;
};

// Get All Reviews for Admin
export const getAllAdminReviewsController = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const pageValue = Number(req.query.page ?? 1);
    const limitValue = Number(req.query.limit ?? 10);

    if (
      !Number.isInteger(pageValue) ||
      pageValue < 1 ||
      !Number.isInteger(limitValue) ||
      limitValue < 1
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid pagination parameters.",
      });
    }

    const statusValue = req.query.status;
    const productIdValue = req.query.productId;
    const customerIdValue = req.query.customerId;

    const allowedStatuses: ReviewStatus[] = [
      "pending",
      "approved",
      "rejected",
    ];

    if (
      statusValue !== undefined &&
      (typeof statusValue !== "string" ||
        !allowedStatuses.includes(statusValue as ReviewStatus))
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid review status filter.",
      });
    }

    if (
      productIdValue !== undefined &&
      typeof productIdValue !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID filter.",
      });
    }

    if (
      customerIdValue !== undefined &&
      typeof customerIdValue !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid customer ID filter.",
      });
    }

    const result = await getAllAdminReviews({
      page: pageValue,
      limit: limitValue,
      status: statusValue as ReviewStatus | undefined,
      productId: productIdValue as string | undefined,
      customerId: customerIdValue as string | undefined,
    });

    res.status(200).json({
      success: true,
      message: "Reviews retrieved successfully.",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

// Get Specific Review Details
export const getAdminReviewByIdController = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const reviewId = getReviewId(req);

    const review = await getAdminReviewById(reviewId);

    res.status(200).json({
      success: true,
      message: "Review details retrieved successfully.",
      data: review,
    });
  } catch (error) {
    next(error);
  }
};

// Approve or Reject Review
export const moderateAdminReviewController = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const reviewId = getReviewId(req);
    const adminId = req.user?.id;

    if (!adminId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    const result = await moderateAdminReview(
      reviewId,
      adminId,
      req.body,
    );

    res.status(200).json({
      success: true,
      message: `Review ${req.body.status} successfully.`,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};
