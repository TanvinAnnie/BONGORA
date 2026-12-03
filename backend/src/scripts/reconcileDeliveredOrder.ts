
import "dotenv/config";

import mongoose, { Types } from "mongoose";

import connectDB from "../config/db";
import Order from "../models/Order";
import SellerOrder from "../models/SellerOrder";

const TARGET_ORDER_ID = "6b10480b87c93a8f922c542e";

const reconcileDeliveredOrder = async (): Promise<void> => {
  if (!Types.ObjectId.isValid(TARGET_ORDER_ID)) {
    throw new Error("Invalid target order ID.");
  }

  await connectDB();

  const session = await mongoose.startSession();

  try {
    await session.withTransaction(async () => {
      // 1. Find the Specific Parent Order
      const order = await Order.findById(
        TARGET_ORDER_ID
      ).session(session);

      if (!order) {
        throw new Error("Target order not found.");
      }

      // 2. Verify Existing Parent Order Status
      if (order.status === "delivered") {
        console.log("Order is already delivered. No update needed.");
        return;
      }

      if (order.status !== "pending") {
        throw new Error(
          `Unexpected parent order status: ${order.status}`
        );
      }

      // 3. Verify Seller Order References
      if (!order.sellerOrders.length) {
        throw new Error("Parent order has no seller orders.");
      }

      const sellerOrders = await SellerOrder.find({
        order: order._id,
      }).session(session);

      if (
        sellerOrders.length !== order.sellerOrders.length
      ) {
        throw new Error(
          "Seller order count does not match parent order references."
        );
      }

      const actualIds = new Set(
        sellerOrders.map((item) => item._id.toString())
      );

      const referencesMatch = order.sellerOrders.every(
        (id) => actualIds.has(id.toString())
      );

      if (!referencesMatch) {
        throw new Error(
          "Seller order references do not match database records."
        );
      }

      // 4. Ensure Every Seller Order Is Delivered
      const allDelivered = sellerOrders.every(
        (item) => item.status === "delivered"
      );

      if (!allDelivered) {
        throw new Error(
          "Not all seller orders are delivered. Reconciliation cancelled."
        );
      }

      // 5. Update Only Parent Order Status
      order.status = "delivered";

      order.statusHistory.push({
        status: "delivered",
        note:
          "Parent order status reconciled after verifying all seller orders were delivered.",
        changedAt: new Date(),
      });

      await order.save({ session });

      console.log("Parent order reconciliation completed.");
    });

    // 6. Verify Final Database State
    const updatedOrder = await Order.findById(
      TARGET_ORDER_ID
    );

    if (!updatedOrder) {
      throw new Error("Unable to retrieve reconciled order.");
    }

    console.log("Final Order Status:", updatedOrder.status);
    console.log(
      "Payment Status remains:",
      updatedOrder.paymentStatus
    );

  } finally {
    await session.endSession();
    await mongoose.disconnect();
  }
};

reconcileDeliveredOrder()
  .then(() => {
    console.log("Reconciliation script finished.");
    process.exit(0);
  })
  .catch(async (error: unknown) => {
    console.error("Reconciliation failed:", error);
    await mongoose.disconnect();
    process.exit(1);
  });
