
import mongoose from "mongoose";

import SellerOrder, {
  type ISellerOrder,
} from "../models/SellerOrder";
import Order from "../models/Order";
import ProductVariant from "../models/ProductVariant";
import { createCommissionForDeliveredSellerOrder } from "./commission.service";
import { createNotification } from "./notification.service";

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
  data: UpdateSellerOrderStatusInput,
) => {
  if (
    !mongoose.Types.ObjectId.isValid(sellerId) ||
    !mongoose.Types.ObjectId.isValid(sellerOrderId)
  ) {
    throw new Error("Invalid seller or order ID");
  }

  const sellerObjectId = new mongoose.Types.ObjectId(sellerId);
  const sellerOrderObjectId = new mongoose.Types.ObjectId(
    sellerOrderId,
  );

  const session = await mongoose.startSession();

  try {
    let orderNumber = "";
    let commissionId = "";

    // 1. Execute Transaction
    const updatedSellerOrder = await session.withTransaction(
      async (): Promise<ISellerOrder> => {
        // Find Seller Order Owned by Seller
        const sellerOrder = await SellerOrder.findOne({
          _id: sellerOrderObjectId,
          seller: sellerObjectId,
        }).session(session);

        if (!sellerOrder) {
          throw new Error("Seller order not found");
        }

        // Validate Status Transition
        const currentStatus =
          sellerOrder.status as SellerOrderStatus;

        const allowedNextStatuses =
          allowedTransitions[currentStatus];

        if (!allowedNextStatuses.includes(data.status)) {
          throw new Error(
            `Cannot change order status from ${currentStatus} to ${data.status}`,
          );
        }

        // Update Seller Order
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

        // Restore variant stock when Seller Order is cancelled
        if (data.status === "cancelled") {
          for (const item of sellerOrder.items) {
            await ProductVariant.updateOne(
              {
                _id: item.variant,
                product: item.product,
              },
              {
                $inc: {
                  stock: item.quantity,
                },
              },
              { session },
            );
          }
        }

        // Create Commission when Seller Order is delivered
        if (data.status === "delivered") {
          const commission =
            await createCommissionForDeliveredSellerOrder(
              sellerOrder,
              session,
            );

          commissionId = commission._id.toString();
        }

        // Find Parent Order
        const parentOrder = await Order.findById(
          sellerOrder.order,
        ).session(session);

        if (!parentOrder) {
          throw new Error("Parent order not found");
        }

        orderNumber = parentOrder.orderNumber;

        // Get All Seller Orders Under This Parent Order
        const sellerOrders = await SellerOrder.find({
          order: parentOrder._id,
        }).session(session);

        if (
          sellerOrders.length !== parentOrder.sellerOrders.length
        ) {
          throw new Error(
            "Seller order records do not match the parent order.",
          );
        }

        // Synchronize Parent Order When All Sellers Deliver
        const allDelivered =
          sellerOrders.length > 0 &&
          sellerOrders.every(
            (item) => item.status === "delivered",
          );

        if (allDelivered && parentOrder.status !== "delivered") {
          parentOrder.status = "delivered";

          parentOrder.statusHistory.push({
            status: "delivered",
            note:
              "All seller orders have been successfully delivered.",
            changedBy: sellerObjectId,
            changedAt: new Date(),
          });

          await parentOrder.save({ session });
        }

        // Synchronize Parent Order When All Sellers Cancel
        const allCancelled =
          sellerOrders.length > 0 &&
          sellerOrders.every(
            (item) => item.status === "cancelled",
          );

        if (allCancelled && parentOrder.status !== "cancelled") {
          parentOrder.status = "cancelled";

          parentOrder.statusHistory.push({
            status: "cancelled",
            note: "All seller orders have been cancelled.",
            changedBy: sellerObjectId,
            changedAt: new Date(),
          });

          await parentOrder.save({ session });
        }

        // IMPORTANT: Return updated document from transaction
        return sellerOrder;
      },
    );

    if (!updatedSellerOrder) {
      throw new Error("Unable to update seller order status.");
    }

    // 2. Create Customer Notification After Transaction Commits
    const notificationTasks: Promise<unknown>[] = [
      createNotification({
        recipient: updatedSellerOrder.customer.toString(),
        recipientRole: "customer",
        notificationType: "order_status_updated",
        title: "Order Status Updated",
        message: `Your order ${orderNumber} has been updated to ${data.status}.`,
        relatedOrder: updatedSellerOrder.order.toString(),
        relatedSellerOrder: updatedSellerOrder._id.toString(),
      }),
    ];

    // 3. Notify Seller When Commission Is Earned
    if (data.status === "delivered" && commissionId) {
      notificationTasks.push(
        createNotification({
          recipient: sellerObjectId.toString(),
          recipientRole: "seller",
          notificationType: "commission_earned",
          title: "Commission Earned",
          message: `Commission has been calculated for order ${orderNumber}.`,
          relatedOrder: updatedSellerOrder.order.toString(),
          relatedSellerOrder: updatedSellerOrder._id.toString(),
          relatedCommission: commissionId,
        }),
      );
    }

    // 4. Notification failure must not roll back the order update
    const notificationResults =
      await Promise.allSettled(notificationTasks);

    const failedNotifications = notificationResults.filter(
      (result) => result.status === "rejected",
    );

    if (failedNotifications.length > 0) {
      console.error(
        `${failedNotifications.length} order status notification(s) could not be created.`,
        failedNotifications,
      );
    }

    return updatedSellerOrder;
  } finally {
    await session.endSession();
  }
};
