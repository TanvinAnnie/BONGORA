
import mongoose from "mongoose";
import Order from "../models/Order";
import SellerOrder from "../models/SellerOrder";
import Payment from "../models/Payment";

interface OrderQueryOptions {
  page?: number;
  limit?: number;
}

const getPagination = (options: OrderQueryOptions) => {
  const page = Math.max(1, Number(options.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(options.limit) || 10));

  return {
    page,
    limit,
    skip: (page - 1) * limit,
  };
};

export const getCustomerOrders = async (
  customerId: string,
  options: OrderQueryOptions = {},
) => {
  if (!mongoose.Types.ObjectId.isValid(customerId)) {
    throw new Error("Invalid customer ID");
  }

  const { page, limit, skip } = getPagination(options);

  const filter = { customer: customerId };

  const [orders, totalOrders] = await Promise.all([
    Order.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate({
        path: "sellerOrders",
        select: "store status items subtotal deliveryCharge totalAmount",
        populate: {
          path: "store",
          select: "storeName slug logo",
        },
      })
      .lean(),

    Order.countDocuments(filter),
  ]);

  return {
    orders,
    pagination: {
      currentPage: page,
      totalPages: Math.ceil(totalOrders / limit),
      totalOrders,
      limit,
      hasNextPage: page * limit < totalOrders,
      hasPreviousPage: page > 1,
    },
  };
};

export const getCustomerOrderById = async (
  customerId: string,
  orderId: string,
) => {
  if (
    !mongoose.Types.ObjectId.isValid(customerId) ||
    !mongoose.Types.ObjectId.isValid(orderId)
  ) {
    throw new Error("Invalid customer or order ID");
  }

  const order = await Order.findOne({
    _id: orderId,
    customer: customerId,
  })
    .populate({
      path: "sellerOrders",
      populate: {
        path: "store",
        select: "storeName slug logo",
      },
    })
    .lean();

  if (!order) {
    throw new Error("Order not found");
  }

  const payment = await Payment.find({ order: order._id })
    .sort({ attemptNumber: -1 })
    .select(
      "paymentMethod transactionId amount status attemptNumber verifiedAt failureReason createdAt",
    )
    .lean();

  return {
    order,
    payments: payment,
  };
};
