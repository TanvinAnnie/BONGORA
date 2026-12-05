
import mongoose from "mongoose";

import SellerOrder from "../models/SellerOrder";
import Order from "../models/Order";
import { createCommissionForDeliveredSellerOrder } from "./commission.service";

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

// Update Seller Order Status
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

  const sellerObjectId = new mongoose.Types.ObjectId(sellerId);
  const sellerOrderObjectId = new mongoose.Types.ObjectId(
    sellerOrderId
  );

  const session = await mongoose.startSession();

  let updatedSellerOrder = null;

  try {
    await session.withTransaction(async () => {
      // 1. Find Seller Order Owned by Seller
      const sellerOrder = await SellerOrder.findOne({
        _id: sellerOrderObjectId,
        seller: sellerObjectId,
      }).session(session);

      if (!sellerOrder) {
        throw new Error("Seller order not found");
      }

      // 2. Validate Status Transition
      const currentStatus =
        sellerOrder.status as SellerOrderStatus;

      const allowedNextStatuses =
        allowedTransitions[currentStatus];

      if (!allowedNextStatuses.includes(data.status)) {
        throw new Error(
          `Cannot change order status from ${currentStatus} to ${data.status}`
        );
      }

      // 3. Update Seller Order
      sellerOrder.status = data.status;

      sellerOrder.statusHistory.push({
        status: data.status,
        note:
          data.note?.trim() ||
          `Order status updated to ${data.status}.`,
        changedBy: sellerObjectId,
        changedAt: new Date(),
      });

      await sellerOrder.save({ session });

      // 4. Create Commission when Seller Order is delivered.
if (data.status === "delivered") {
  await createCommissionForDeliveredSellerOrder(
    sellerOrder,
    session,
  );
}

      // 4. Find Parent Order
      const parentOrder = await Order.findById(
        sellerOrder.order
      ).session(session);

      if (!parentOrder) {
        throw new Error("Parent order not found");
      }

      // 5. Get All Seller Orders Under This Parent Order
      const sellerOrders = await SellerOrder.find({
        order: parentOrder._id,
      }).session(session);

      if (
        sellerOrders.length !== parentOrder.sellerOrders.length
      ) {
        throw new Error(
          "Seller order records do not match the parent order."
        );
      }

      // 6. Synchronize Parent Order When All Sellers Deliver
      const allDelivered =
        sellerOrders.length > 0 &&
        sellerOrders.every(
          (item) => item.status === "delivered"
        );

      if (allDelivered && parentOrder.status !== "delivered") {
        parentOrder.status = "delivered";

        parentOrder.statusHistory.push({
          status: "delivered",
          note: "All seller orders have been successfully delivered.",
          changedBy: sellerObjectId,
          changedAt: new Date(),
        });

        await parentOrder.save({ session });
      }

      updatedSellerOrder = sellerOrder;
    });

    if (!updatedSellerOrder) {
      throw new Error("Unable to update seller order status.");
    }

    return updatedSellerOrder;
  } finally {
    await session.endSession();
  }
};
