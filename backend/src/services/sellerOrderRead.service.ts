
import mongoose from "mongoose";
import SellerOrder from "../models/SellerOrder";

interface SellerOrderQueryOptions {
  page?: number;
  limit?: number;
}

const getPagination = (options: SellerOrderQueryOptions) => {
  const page = Math.max(1, Number(options.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(options.limit) || 10));

  return {
    page,
    limit,
    skip: (page - 1) * limit,
  };
};

export const getSellerOrders = async (
  sellerId: string,
  options: SellerOrderQueryOptions = {},
) => {
  if (!mongoose.Types.ObjectId.isValid(sellerId)) {
    throw new Error("Invalid seller ID");
  }

  const { page, limit, skip } = getPagination(options);

  const filter = { seller: sellerId };

  const [orders, totalOrders] = await Promise.all([
    SellerOrder.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate({
        path: "store",
        select: "storeName slug logo",
      })
      .populate({
        path: "order",
        select:
          "orderNumber shippingAddress paymentMethod paymentStatus status createdAt",
      })
      .lean(),

    SellerOrder.countDocuments(filter),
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

export const getSellerOrderById = async (
  sellerId: string,
  sellerOrderId: string,
) => {
  if (
    !mongoose.Types.ObjectId.isValid(sellerId) ||
    !mongoose.Types.ObjectId.isValid(sellerOrderId)
  ) {
    throw new Error("Invalid seller or order ID");
  }

  const order = await SellerOrder.findOne({
    _id: sellerOrderId,
    seller: sellerId,
  })
    .populate({
      path: "store",
      select: "storeName slug logo",
    })
    .populate({
      path: "order",
      select:
        "orderNumber shippingAddress paymentMethod paymentStatus status createdAt",
    })
    .lean();

  if (!order) {
    throw new Error("Seller order not found");
  }

  return order;
};
