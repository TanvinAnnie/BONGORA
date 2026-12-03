
import type { Response, NextFunction } from "express";

import type { AuthRequest } from "../middlewares/auth.middleware";

import {
  getAllAdminCoupons,
  getAdminCouponById,
  createAdminCoupon,
  updateAdminCoupon,
  deleteAdminCoupon,
} from "../services/adminCoupon.service";

import type {
  CouponDiscountType,
} from "../models/Coupon";

// Safely Read Coupon ID
const getCouponId = (req: AuthRequest): string => {
  const couponId = req.params.couponId;

  if (typeof couponId !== "string" || !couponId.trim()) {
    throw new Error("Invalid coupon ID.");
  }

  return couponId;
};

// Get All Admin Coupons
export const getAllAdminCouponsController = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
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

    const searchValue = req.query.search;
    const activeValue = req.query.isActive;
    const discountTypeValue = req.query.discountType;

    if (
      searchValue !== undefined &&
      typeof searchValue !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid coupon search parameter.",
      });
    }

    let isActive: boolean | undefined;

    if (activeValue !== undefined) {
      if (
        activeValue !== "true" &&
        activeValue !== "false"
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid coupon active status filter.",
        });
      }

      isActive = activeValue === "true";
    }

    const allowedDiscountTypes: CouponDiscountType[] = [
      "percentage",
      "fixed",
    ];

    if (
      discountTypeValue !== undefined &&
      (typeof discountTypeValue !== "string" ||
        !allowedDiscountTypes.includes(
          discountTypeValue as CouponDiscountType
        ))
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid coupon discount type filter.",
      });
    }

    const result = await getAllAdminCoupons({
      page: pageValue,
      limit: limitValue,
      search: searchValue as string | undefined,
      isActive,
      discountType:
        discountTypeValue as CouponDiscountType | undefined,
    });

    res.status(200).json({
      success: true,
      message: "Coupons retrieved successfully.",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

// Get Admin Coupon Details
export const getAdminCouponByIdController = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const couponId = getCouponId(req);

    const result = await getAdminCouponById(couponId);

    res.status(200).json({
      success: true,
      message: "Coupon details retrieved successfully.",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

// Create Admin Coupon
export const createAdminCouponController = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user?.id) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    const coupon = await createAdminCoupon(
      req.body,
      req.user.id
    );

    res.status(201).json({
      success: true,
      message: "Coupon created successfully.",
      data: coupon,
    });
  } catch (error) {
    next(error);
  }
};

// Update Admin Coupon
export const updateAdminCouponController = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const couponId = getCouponId(req);

    const coupon = await updateAdminCoupon(
      couponId,
      req.body
    );

    res.status(200).json({
      success: true,
      message: "Coupon updated successfully.",
      data: coupon,
    });
  } catch (error) {
    next(error);
  }
};

// Delete Admin Coupon
export const deleteAdminCouponController = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const couponId = getCouponId(req);

    const result = await deleteAdminCoupon(couponId);

    res.status(200).json({
      success: true,
      message: result.message,
    });
  } catch (error) {
    next(error);
  }
};
