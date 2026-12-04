
import { Response, NextFunction } from "express";

import { AuthRequest } from "../middlewares/auth.middleware";

import {
  getSellerReturns,
  getSellerReturnById,
  reviewSellerReturn,
} from "../services/sellerReturn.service";

// Get Seller's Return Requests.
export const getMySellerReturns = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const sellerId = req.user?.id;

    if (!sellerId) {
      res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
      return;
    }

    const page = Number(req.query.page ?? 1);
    const limit = Number(req.query.limit ?? 10);

    const status =
      typeof req.query.status === "string"
        ? req.query.status
        : undefined;

    const result = await getSellerReturns(
      sellerId,
      page,
      limit,
      status,
    );

    res.status(200).json({
      success: true,
      message: "Seller return requests retrieved successfully.",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

// Get Seller Return Request Details.
export const getMySellerReturnById = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const sellerId = req.user?.id;

    if (!sellerId) {
      res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
      return;
    }

    const returnId = req.params.returnId;

    if (typeof returnId !== "string") {
      res.status(400).json({
        success: false,
        message: "Invalid return ID.",
      });
      return;
    }

    const returnRequest = await getSellerReturnById(
      sellerId,
      returnId,
    );

    res.status(200).json({
      success: true,
      message: "Return request retrieved successfully.",
      data: returnRequest,
    });
  } catch (error) {
    next(error);
  }
};

// Approve or Reject Seller Return Request.
export const reviewSellerReturnController = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const sellerId = req.user?.id;

    if (!sellerId) {
      res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
      return;
    }

    const returnId = req.params.returnId;

    if (typeof returnId !== "string") {
      res.status(400).json({
        success: false,
        message: "Invalid return ID.",
      });
      return;
    }

   const updatedReturn = await reviewSellerReturn(
  sellerId,
  returnId,
  req.body,
);

res.status(200).json({
  success: true,
  message: "Return request reviewed successfully.",
  data: updatedReturn,
});
  } catch (error) {
    next(error);
  }
};
