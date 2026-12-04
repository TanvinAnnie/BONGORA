
import { NextFunction, Response } from "express";
import { AuthRequest } from "../middlewares/auth.middleware";
import {
  getAllAdminReturns,
  getAdminReturnById,
  updateAdminReturnStatus,
} from "../services/adminReturn.service";

const getQueryString = (
  value: unknown,
): string | undefined => {
  return typeof value === "string" ? value : undefined;
};

const getQueryNumber = (
  value: unknown,
): number | undefined => {
  if (typeof value !== "string" || value.trim() === "") {
    return undefined;
  }

  const parsed = Number(value);

  return Number.isInteger(parsed) ? parsed : undefined;
};

/**
 * GET /api/admin/returns
 * Get all return requests with filters and pagination.
 */
export const getAllReturns = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const result = await getAllAdminReturns({
      page: getQueryNumber(req.query.page),
      limit: getQueryNumber(req.query.limit),
      status: getQueryString(req.query.status),
      sellerId: getQueryString(req.query.sellerId),
      customerId: getQueryString(req.query.customerId),
      productId: getQueryString(req.query.productId),
    });

    res.status(200).json({
      success: true,
      message: "Return requests retrieved successfully.",
      data: result.returns,
      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/admin/returns/:returnId
 * Get a single return request.
 */
export const getReturnById = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const { returnId } = req.params;

    if (typeof returnId !== "string") {
      res.status(400).json({
        success: false,
        message: "Invalid return ID.",
      });
      return;
    }

    const returnRequest = await getAdminReturnById(returnId);

    res.status(200).json({
      success: true,
      message: "Return request retrieved successfully.",
      data: returnRequest,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/admin/returns/:returnId/status
 * Update return status by Admin.
 */
export const updateReturnStatus = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const { returnId } = req.params;
    const adminId = req.user?.id;

    if (typeof returnId !== "string") {
      res.status(400).json({
        success: false,
        message: "Invalid return ID.",
      });
      return;
    }

    if (!adminId) {
      res.status(401).json({
        success: false,
        message: "Admin authentication required.",
      });
      return;
    }

    const updatedReturn = await updateAdminReturnStatus(
      returnId,
      adminId,
      req.body,
    );

    res.status(200).json({
      success: true,
      message: "Return status updated successfully.",
      data: updatedReturn,
    });
  } catch (error) {
    next(error);
  }
};
