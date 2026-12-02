
import mongoose, { Types } from "mongoose";
import { randomBytes } from "crypto";

import Payment from "../models/Payment";
import Order from "../models/Order";

// Allow Simulated Payments Only in Explicit Test Mode
const ensureSimulatedPaymentsEnabled = (): void => {
  const isEnabled =
    process.env.NODE_ENV !== "production" &&
    process.env.ENABLE_SIMULATED_PAYMENTS === "true";

  if (!isEnabled) {
    throw new Error(
      "Simulated payments are disabled in this environment."
    );
  }
};

// Simulated Payment Outcome
export type SimulatedPaymentOutcome = "success" | "failure";

// Generate Simulated Transaction ID
const generateTransactionId = (): string => {
  const timestamp = Date.now();
  const random = randomBytes(4).toString("hex").toUpperCase();

  return `SIM-${timestamp}-${random}`;
};

// Validate MongoDB ObjectId
const validateObjectId = (
  id: string,
  fieldName: string
): void => {
  if (!Types.ObjectId.isValid(id)) {
    throw new Error(`Invalid ${fieldName}.`);
  }
};

// Get Customer Payment History
export const getMyPayments = async (customerId: string) => {
  validateObjectId(customerId, "customer ID");

  return Payment.find({
    customer: new Types.ObjectId(customerId),
  })
    .populate(
      "order",
      "orderNumber grandTotal status paymentStatus createdAt"
    )
    .sort({ createdAt: -1 });
};

// Get Customer Payment Details
export const getMyPaymentById = async (
  customerId: string,
  paymentId: string
) => {
  validateObjectId(customerId, "customer ID");
  validateObjectId(paymentId, "payment ID");

  const payment = await Payment.findOne({
    _id: paymentId,
    customer: customerId,
  }).populate(
    "order",
    "orderNumber grandTotal status paymentStatus createdAt"
  );

  if (!payment) {
    throw new Error("Payment not found.");
  }

  return payment;
};

// Create a New Payment Attempt After Failure
export const retryPayment = async (
  customerId: string,
  orderId: string
) => {

     ensureSimulatedPaymentsEnabled();
     
  validateObjectId(customerId, "customer ID");
  validateObjectId(orderId, "order ID");

  const customerObjectId = new Types.ObjectId(customerId);
  const orderObjectId = new Types.ObjectId(orderId);

  const session = await mongoose.startSession();

  let createdPayment = null;

  try {
    await session.withTransaction(async () => {
      // 1. Verify Order Ownership
      const order = await Order.findOne({
        _id: orderObjectId,
        customer: customerObjectId,
      }).session(session);

      if (!order) {
        throw new Error("Order not found.");
      }

      // 2. Only Simulated Payments Can Be Retried
      if (order.paymentMethod !== "simulated") {
        throw new Error(
          "Only simulated payments can be retried through this process."
        );
      }

      // 3. Prevent Retry for Cancelled or Returned Orders
      if (
        order.status === "cancelled" ||
        order.status === "returned"
      ) {
        throw new Error(
          "Payment cannot be retried for this order."
        );
      }

      // 4. Only Failed Payments Can Be Retried
      if (order.paymentStatus !== "failed") {
        throw new Error(
          "Only failed payments can be retried."
        );
      }

      // 5. Get Latest Payment Attempt
      const latestPayment = await Payment.findOne({
        order: orderObjectId,
        customer: customerObjectId,
      })
        .sort({ attemptNumber: -1 })
        .session(session);

      if (!latestPayment || latestPayment.status !== "failed") {
        throw new Error(
          "The latest payment attempt is not eligible for retry."
        );
      }

      // 6. Create New Payment Attempt
      const [payment] = await Payment.create(
        [
          {
            order: orderObjectId,
            customer: customerObjectId,
            paymentMethod: "simulated",
            amount: order.grandTotal,
            status: "pending",
            attemptNumber: latestPayment.attemptNumber + 1,
          },
        ],
        { session }
      );

      // 7. Synchronize Parent Order Payment Status
      const orderUpdate = await Order.updateOne(
        {
          _id: orderObjectId,
          customer: customerObjectId,
          paymentStatus: "failed",
        },
        {
          $set: {
            paymentStatus: "pending",
          },
        },
        { session }
      );

      if (orderUpdate.modifiedCount !== 1) {
        throw new Error(
          "Unable to update order payment status."
        );
      }

      createdPayment = payment;
    });

    if (!createdPayment) {
      throw new Error("Unable to create payment attempt.");
    }

    return createdPayment;
  } finally {
    await session.endSession();
  }
};

// Process Simulated Payment
export const simulatePayment = async (
  customerId: string,
  paymentId: string,
  outcome: SimulatedPaymentOutcome
) => {
  // 1. Check Explicit Test Mode Permission
  ensureSimulatedPaymentsEnabled();

  validateObjectId(customerId, "customer ID");
  validateObjectId(paymentId, "payment ID");

  // 2. Validate Outcome
  if (!["success", "failure"].includes(outcome)) {
    throw new Error("Invalid simulated payment outcome.");
  }

  const customerObjectId = new Types.ObjectId(customerId);
  const paymentObjectId = new Types.ObjectId(paymentId);

  const session = await mongoose.startSession();

  let updatedPayment = null;

  try {
    await session.withTransaction(async () => {
      // 3. Verify Payment Ownership
      const payment = await Payment.findOne({
        _id: paymentObjectId,
        customer: customerObjectId,
      }).session(session);

      if (!payment) {
        throw new Error("Payment not found.");
      }

      // 4. Only Simulated Payments Are Supported
      if (payment.paymentMethod !== "simulated") {
        throw new Error(
          "This payment cannot use simulated processing."
        );
      }

      // 5. Prevent Duplicate Processing
      if (payment.status !== "pending") {
        throw new Error(
          "This payment attempt has already been processed."
        );
      }

      // 6. Verify Parent Order
      const order = await Order.findOne({
        _id: payment.order,
        customer: customerObjectId,
        paymentMethod: "simulated",
        paymentStatus: "pending",
      }).session(session);

      if (!order) {
        throw new Error(
          "The associated order is not eligible for payment processing."
        );
      }

      // 7. Only the Latest Attempt Can Be Processed
      const latestPayment = await Payment.findOne({
        order: order._id,
      })
        .sort({ attemptNumber: -1 })
        .session(session);

      if (
        !latestPayment ||
        !latestPayment._id.equals(payment._id)
      ) {
        throw new Error(
          "Only the latest payment attempt can be processed."
        );
      }

      // 8. Determine Simulated Result
      const paymentStatus =
        outcome === "success" ? "paid" : "failed";

      const failureReason =
        outcome === "failure"
          ? "Simulated payment failed."
          : undefined;

      // 9. Update Payment Attempt
      const paymentUpdate = await Payment.updateOne(
        {
          _id: paymentObjectId,
          customer: customerObjectId,
          status: "pending",
        },
        {
          $set: {
            status: paymentStatus,
            transactionId: generateTransactionId(),
            verifiedAt: new Date(),
            failureReason,
          },
        },
        { session }
      );

      if (paymentUpdate.modifiedCount !== 1) {
        throw new Error(
          "Payment has already been processed."
        );
      }

      // 10. Synchronize Parent Order
      const orderUpdate = await Order.updateOne(
        {
          _id: order._id,
          customer: customerObjectId,
          paymentStatus: "pending",
        },
        {
          $set: {
            paymentStatus,
          },
        },
        { session }
      );

      if (orderUpdate.modifiedCount !== 1) {
        throw new Error(
          "Unable to synchronize order payment status."
        );
      }

      // 11. Return Updated Payment
      updatedPayment = await Payment.findById(
        paymentObjectId
      ).session(session);
    });

    if (!updatedPayment) {
      throw new Error("Unable to process simulated payment.");
    }

    return updatedPayment;
  } finally {
    await session.endSession();
  }
};
