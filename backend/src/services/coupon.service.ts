
import { Types } from "mongoose";

import Coupon from "../models/Coupon";
import CouponUsage from "../models/CouponUsage";
import Cart from "../models/Cart";
import Product from "../models/Product";
import Store from "../models/Store";
import Category from "../models/Category";

interface CouponPreviewResult {
  coupon: {
    id: string;
    code: string;
    discountType: "percentage" | "fixed";
    discountValue: number;
  };
  orderProductAmount: number;
  eligibleProductAmount: number;
  discountAmount: number;
  message: string;
}

// Validate Coupon and Calculate Customer Discount Preview
export const validateCustomerCoupon = async (
  customerId: string,
  couponCode: string
): Promise<CouponPreviewResult> => {
  if (!Types.ObjectId.isValid(customerId)) {
    throw new Error("Invalid customer ID.");
  }

  const customerObjectId = new Types.ObjectId(customerId);

  const normalizedCode = couponCode.trim().toUpperCase();

  if (!normalizedCode) {
    throw new Error("Please provide a coupon code.");
  }

  // 1. Find Coupon
  const coupon = await Coupon.findOne({
    code: normalizedCode,
  });

  if (!coupon) {
    throw new Error("Invalid coupon code.");
  }

  // 2. Check Active Status
  if (!coupon.isActive) {
    throw new Error("This coupon is currently inactive.");
  }

  // 3. Check Coupon Validity Dates
  const now = new Date();

  if (now < coupon.startsAt) {
    throw new Error("This coupon is not available yet.");
  }

  if (now >= coupon.expiresAt) {
    throw new Error("This coupon has expired.");
  }

  // 4. Check Global Usage Limit
  if (coupon.usageCount >= coupon.usageLimit) {
    throw new Error("This coupon usage limit has been reached.");
  }

  // 5. Check Customer Usage Limit
  const customerUsageCount = await CouponUsage.countDocuments({
    coupon: coupon._id,
    customer: customerObjectId,
  });

  if (customerUsageCount >= coupon.perUserLimit) {
    const error = new Error(
  "You have already reached the usage limit for this coupon."
) as Error & { statusCode: number };

error.statusCode = 409;
throw error;
  }

  // 6. Retrieve Customer Cart
  const cart = await Cart.findOne({
    customer: customerObjectId,
  });

  if (!cart || cart.items.length === 0) {
    throw new Error("Your shopping cart is empty.");
  }

  // 7. Calculate Current Product Subtotals
  let orderProductAmount = 0;
  let eligibleProductAmount = 0;

  const eligibleProductIds = new Set(
  (coupon.eligibleProducts as Types.ObjectId[]).map(
    (id: Types.ObjectId) => id.toString()
  )
);

  for (const cartItem of cart.items) {
    const product = await Product.findById(cartItem.product);

    if (!product || product.status !== "published") {
      throw new Error(
        "One or more products in your cart are no longer available."
      );
    }

    const [activeStore, activeCategory] = await Promise.all([
      Store.findOne({ _id: product.store, status: "active" }).select("_id"),
      Category.findOne({ _id: product.category, isActive: true }).select("_id"),
    ]);

    if (!activeStore || !activeCategory) {
      throw new Error(
        `Product "${product.name}" is currently unavailable.`
      );
    }

    if (
      !Number.isInteger(cartItem.quantity) ||
      cartItem.quantity < 1
    ) {
      throw new Error("Invalid product quantity in your cart.");
    }

    const itemSubtotal = product.price * cartItem.quantity;

    if (
      !Number.isFinite(product.price) ||
      product.price < 0 ||
      !Number.isFinite(itemSubtotal)
    ) {
      throw new Error(
        `Invalid price for product "${product.name}".`
      );
    }

    orderProductAmount += itemSubtotal;

    const isEligible =
      coupon.applicability === "all" ||
      eligibleProductIds.has(product._id.toString());

    if (isEligible) {
      eligibleProductAmount += itemSubtotal;
    }
  }

  // 8. Check Eligible Products
  if (eligibleProductAmount <= 0) {
    throw new Error(
      "Your cart does not contain products eligible for this coupon."
    );
  }

  // 9. Check Minimum Order Amount
  if (eligibleProductAmount < coupon.minOrderAmount) {
    throw new Error(
      `Minimum eligible product amount of ${coupon.minOrderAmount} is required for this coupon.`
    );
  }

  // 10. Calculate Discount
  let discountAmount = 0;

  if (coupon.discountType === "percentage") {
    discountAmount =
      (eligibleProductAmount * coupon.discountValue) / 100;

    if (coupon.maxDiscountAmount !== undefined) {
      discountAmount = Math.min(
        discountAmount,
        coupon.maxDiscountAmount
      );
    }
  } else {
    discountAmount = Math.min(
      coupon.discountValue,
      eligibleProductAmount
    );
  }

  // 11. Validate Final Discount
  discountAmount = Math.round(
    (discountAmount + Number.EPSILON) * 100
  ) / 100;

  if (
    !Number.isFinite(discountAmount) ||
    discountAmount <= 0 ||
    discountAmount > eligibleProductAmount
  ) {
    throw new Error("Unable to calculate a valid coupon discount.");
  }

  // 12. Return Preview Without Recording Coupon Usage
  return {
    coupon: {
      id: coupon._id.toString(),
      code: coupon.code,
      discountType: coupon.discountType,
      discountValue: coupon.discountValue,
    },
    orderProductAmount,
    eligibleProductAmount,
    discountAmount,
    message: "Coupon applied successfully.",
  };
};
