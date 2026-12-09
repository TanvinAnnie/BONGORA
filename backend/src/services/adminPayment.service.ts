
import mongoose, { Types } from "mongoose";

import Payment, {
  PaymentMethod,
  PaymentStatus,
} from "../models/Payment";

import Order from "../models/Order";
import SellerOrder from "../models/SellerOrder";

const createError = (message: string, statusCode: number): Error => {
  return Object.assign(new Error(message), { statusCode });
};

// Admin Payment List Filters
interface AdminPaymentFilters {
  page?: number;
  limit?: number;
  status?: PaymentStatus;
  paymentMethod?: PaymentMethod;
}

// Get All Payments for Admin
export const getAllAdminPayments = async (
  filters: AdminPaymentFilters = {}
) => {
  const page = Math.max(1, Math.floor(filters.page ?? 1));
  const limit = Math.min(
    100,
    Math.max(1, Math.floor(filters.limit ?? 10))
  );

  const skip = (page - 1) * limit;

  const query: {
    status?: PaymentStatus;
    paymentMethod?: PaymentMethod;
  } = {};

  if (filters.status) {
    query.status = filters.status;
  }

  if (filters.paymentMethod) {
    query.paymentMethod = filters.paymentMethod;
  }

  const [payments, total] = await Promise.all([
    Payment.find(query)
      .populate(
        "order",
        "orderNumber grandTotal paymentMethod paymentStatus status createdAt"
      )
      .populate("customer", "name email")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),

    Payment.countDocuments(query),
  ]);

  return {
    payments,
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

// Get Specific Payment Details for Admin
export const getAdminPaymentById = async (
  paymentId: string
) => {
  if (!Types.ObjectId.isValid(paymentId)) {
    throw createError("Invalid payment ID.", 400);
  }

  const payment = await Payment.findById(paymentId)
    .populate(
      "order",
      "orderNumber grandTotal totalProductAmount totalDeliveryCharge paymentMethod paymentStatus status shippingAddress createdAt"
    )
    .populate("customer", "name email phone");

  if (!payment) {
    throw createError("Payment not found.", 404);
  }

  return payment;
};

// Verify COD Payment Collection
export const verifyCodPayment = async (
  paymentId: string
) => {
  if (!Types.ObjectId.isValid(paymentId)) {
    throw createError("Invalid payment ID.", 400);
  }

  const paymentObjectId = new Types.ObjectId(paymentId);

  const session = await mongoose.startSession();

  let verifiedPaymentId: Types.ObjectId | null = null;

  try {
    await session.withTransaction(async () => {
      // 1. Find Pending Payment
      const payment = await Payment.findOne({
        _id: paymentObjectId,
        paymentMethod: "cod",
        status: "pending",
      }).session(session);

      if (!payment) {
        throw Object.assign(
  new Error("Pending COD payment not found or already processed."),
  { statusCode: 409 }
);
      }

      // 2. Find Associated Parent Order
      const order = await Order.findOne({
        _id: payment.order,
        customer: payment.customer,
        paymentMethod: "cod",
        paymentStatus: "pending",
      }).session(session);

      if (!order) {
        throw createError(
          "Associated order is not eligible for COD verification.",
          409
        );
      }

      // 3. Verify Seller Orders Exist
      if (!order.sellerOrders.length) {
        throw createError(
          "No seller orders found for this order.",
          409
        );
      }

      // 4. Check All Seller Orders Are Delivered
      const sellerOrders = await SellerOrder.find({
        order: order._id,
      }).session(session);

      if (
        sellerOrders.length !== order.sellerOrders.length ||
        sellerOrders.some(
          (sellerOrder) => sellerOrder.status !== "delivered"
        )
      ) {
        throw createError(
          "COD payment can only be verified after all seller orders are delivered.",
          409
        );
      }

      // 5. Mark Payment as Paid
      const paymentUpdate = await Payment.updateOne(
        {
          _id: paymentObjectId,
          paymentMethod: "cod",
          status: "pending",
        },
        {
          $set: {
            status: "paid",
            verifiedAt: new Date(),
          },
          $unset: {
            failureReason: 1,
          },
        },
        { session }
      );

      if (paymentUpdate.modifiedCount !== 1) {
        throw new Error(
          "Unable to verify COD payment."
        );
      }

      // 6. Synchronize Parent Order Payment Status
      const orderUpdate = await Order.updateOne(
        {
          _id: order._id,
          paymentMethod: "cod",
          paymentStatus: "pending",
        },
        {
          $set: {
            paymentStatus: "paid",
          },
        },
        { session }
      );

      if (orderUpdate.modifiedCount !== 1) {
        throw new Error(
          "Unable to synchronize order payment status."
        );
      }

      verifiedPaymentId = paymentObjectId;
    });

    if (!verifiedPaymentId) {
      throw new Error("COD payment verification failed.");
    }

    // 7. Return Updated Payment
    const verifiedPayment = await Payment.findById(
      verifiedPaymentId
    )
      .populate(
        "order",
        "orderNumber grandTotal paymentMethod paymentStatus status"
      )
      .populate("customer", "name email");

    if (!verifiedPayment) {
      throw new Error(
        "Verified payment could not be retrieved."
      );
    }

    return verifiedPayment;
  } finally {
    await session.endSession();
  }
};