
import mongoose from "mongoose";
import SellerOrder from "../models/SellerOrder";

type SellerOrderStatus =
  | "pending"
  | "confirmed"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled";

interface UpdateSellerOrderStatusInput {
  status: Exclude<SellerOrderStatus, "pending">;
  note?: string;
}

const allowedTransitions: Record<
  SellerOrderStatus,
  SellerOrderStatus[]
> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["processing", "cancelled"],
  processing: ["shipped"],
  shipped: ["delivered"],
  delivered: [],
  cancelled: [],
};

export const updateSellerOrderStatus = async (
  sellerId: string,
  sellerOrderId: string,
  data: UpdateSellerOrderStatusInput
) => {
  if (
    !mongoose.Types.ObjectId.isValid(sellerId) ||
    !mongoose.Types.ObjectId.isValid(sellerOrderId)
  ) {
    throw new Error("Invalid seller or order ID");
  }

  const sellerOrder = await SellerOrder.findOne({
    _id: sellerOrderId,
    seller: sellerId,
  });

  if (!sellerOrder) {
    throw new Error("Seller order not found");
  }

  const currentStatus = sellerOrder.status as SellerOrderStatus;

  const allowedNextStatuses = allowedTransitions[currentStatus];

  if (!allowedNextStatuses.includes(data.status)) {
    throw new Error(
      `Cannot change order status from ${currentStatus} to ${data.status}`
    );
  }

  sellerOrder.status = data.status;

  sellerOrder.statusHistory.push({
    status: data.status,
    note:
      data.note?.trim() ||
      `Order status updated to ${data.status}.`,
    changedBy: new mongoose.Types.ObjectId(sellerId),
    changedAt: new Date(),
  });

  await sellerOrder.save();

  return sellerOrder;
};
