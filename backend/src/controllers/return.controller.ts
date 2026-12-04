
import { Response, NextFunction } from "express";

import { AuthRequest } from "../middlewares/auth.middleware";

import {
  createCustomerReturn,
  getCustomerReturns,
  getCustomerReturnById,
} from "../services/return.service";

// Create Customer Return Request.
export const createReturn = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const customerId = req.user?.id;

    if (!customerId) {
      res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
      return;
    }

    const returnRequest = await createCustomerReturn(
      customerId,
      req.body,
    );

    res.status(201).json({
      success: true,
      message: "Return request submitted successfully.",
      data: returnRequest,
    });
  } catch (error) {
    next(error);
  }
};

// Get Customer's Return Requests.
export const getMyReturns = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const customerId = req.user?.id;

    if (!customerId) {
      res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
      return;
    }

    const page = Number(req.query.page ?? 1);
    const limit = Number(req.query.limit ?? 10);

    const result = await getCustomerReturns(
      customerId,
      page,
      limit,
    );

    res.status(200).json({
      success: true,
      message: "Return requests retrieved successfully.",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

// Get Single Customer Return Request.
export const getMyReturnById = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const customerId = req.user?.id;

    if (!customerId) {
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

const returnRequest = await getCustomerReturnById(
  customerId,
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
