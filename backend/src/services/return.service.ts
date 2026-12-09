
import { randomBytes } from "crypto";
import mongoose, { Types } from "mongoose";

import ReturnModel from "../models/Return";
import SellerOrder from "../models/SellerOrder";
import { createNotification } from "./notification.service";

const ACTIVE_RETURN_STATUSES = [
  "pending",
  "approved",
  "received",
  "refunded",
] as const;

const roundMoney = (amount: number): number => {
  return Math.round((amount + Number.EPSILON) * 100) / 100;
};

const createServiceError = (
  message: string,
  statusCode: number,
): Error & { statusCode: number } => {
  const error = new Error(message) as Error & {
    statusCode: number;
  };

  error.statusCode = statusCode;
  return error;
};

const validateObjectId = (
  id: string,
  fieldName: string,
): void => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw createServiceError(`Invalid ${fieldName}.`, 400);
  }
};

const generateReturnNumber = (): string => {
  const timestamp = Date.now();
  const random = randomBytes(4).toString("hex").toUpperCase();

  return `BONGO-RET-${timestamp}-${random}`;
};

// Create Customer Return Request.
export const createCustomerReturn = async (
  customerId: string,
  data: {
    sellerOrderId: string;
    productId: string;
    variantId: string;
    quantity: number;
    reason:
      | "defective"
      | "wrong_item"
      | "wrong_size"
      | "not_as_described"
      | "quality_issue"
      | "other";
    description?: string;
    evidenceImages?: string[];
  },
) => {
  validateObjectId(customerId, "customer ID");
  validateObjectId(data.sellerOrderId, "seller order ID");
  validateObjectId(data.productId, "product ID");
  validateObjectId(data.variantId, "variant ID");

  if (!Number.isInteger(data.quantity) || data.quantity < 1) {
    throw createServiceError(
      "Return quantity must be a positive whole number.",
      400,
    );
  }

  const customerObjectId = new Types.ObjectId(customerId);
  const sellerOrderObjectId = new Types.ObjectId(data.sellerOrderId);
  const productObjectId = new Types.ObjectId(data.productId);
  const variantObjectId = new Types.ObjectId(data.variantId);

  const session = await mongoose.startSession();

  let result:
    | {
        returnRequest: InstanceType<typeof ReturnModel>;
        refundSummary: {
          unitPrice: number;
          quantity: number;
          subtotal: number;
          discountAmount: number;
          refundAmount: number;
        };
      }
    | undefined;

  try {
    await session.withTransaction(async () => {
      /*
       * 1. Atomically update the SellerOrder.
       *
       * This write acts as a concurrency guard. Concurrent return
       * transactions for the same SellerOrder will conflict and
       * MongoDB can retry transient transaction errors.
       */
      const sellerOrder = await SellerOrder.findOneAndUpdate(
        {
          _id: sellerOrderObjectId,
          customer: customerObjectId,
        },
        {
          $inc: {
            returnRequestVersion: 1,
          },
        },
        {
          new: true,
          session,
          runValidators: true,
        },
      ).lean();

      if (!sellerOrder) {
        throw createServiceError(
          "Seller order not found.",
          404,
        );
      }

      // 2. Only delivered SellerOrders are eligible.
      if (sellerOrder.status !== "delivered") {
        throw createServiceError(
          "Return requests are allowed only for delivered orders.",
          403,
        );
      }

      // 3. Find the exact purchased Product and Variant.
      const matchedItem = sellerOrder.items.find(
        (item) =>
          item.product.toString() === productObjectId.toString() &&
          item.variant.toString() === variantObjectId.toString(),
      );

      if (!matchedItem) {
        throw createServiceError(
          "The selected product and variant were not found in this seller order.",
          404,
        );
      }

      // 4. Validate historical item-level discount.
      const itemDiscount = (
        matchedItem as typeof matchedItem & {
          discountAmount?: number;
        }
      ).discountAmount;

      if (
        itemDiscount === undefined &&
        sellerOrder.discountAmount > 0
      ) {
        throw createServiceError(
          "This historical order does not contain item-level discount information. Its refund amount cannot be calculated safely.",
          409,
        );
      }

      const safeItemDiscount = itemDiscount ?? 0;

      if (
        !Number.isFinite(safeItemDiscount) ||
        safeItemDiscount < 0 ||
        safeItemDiscount > matchedItem.subtotal
      ) {
        throw createServiceError(
          "Invalid historical item discount information.",
          409,
        );
      }

      // 5. Find previous active Return Requests inside this transaction.
      const previousReturns = await ReturnModel.find({
        sellerOrder: sellerOrder._id,
        customer: customerObjectId,
        product: matchedItem.product,
        variant: matchedItem.variant,
        status: { $in: ACTIVE_RETURN_STATUSES },
      })
        .select("quantity discountAmount")
        .session(session)
        .lean();

      let alreadyRequestedQuantity = 0;
      let alreadyReservedDiscount = 0;

      for (const previousReturn of previousReturns) {
        alreadyRequestedQuantity += previousReturn.quantity;

        /*
         * Older Return records may not contain discountAmount.
         * Do not guess their historical refund allocation.
         */
        if (previousReturn.discountAmount === undefined) {
          throw createServiceError(
            "An existing return request does not contain discount allocation information. Manual verification is required before another return can be created.",
            409,
          );
        }

        if (
          !Number.isFinite(previousReturn.discountAmount) ||
          previousReturn.discountAmount < 0
        ) {
          throw createServiceError(
            "An existing return request contains invalid discount information.",
            409,
          );
        }

        alreadyReservedDiscount += previousReturn.discountAmount;
      }

      alreadyReservedDiscount = roundMoney(
        alreadyReservedDiscount,
      );

      // 6. Calculate remaining returnable quantity.
      const remainingQuantity =
        matchedItem.quantity - alreadyRequestedQuantity;

      if (remainingQuantity <= 0) {
        throw createServiceError(
          "No returnable quantity remains for this product variant.",
          409,
        );
      }

      if (data.quantity > remainingQuantity) {
        throw createServiceError(
          `You can return a maximum of ${remainingQuantity} more item(s).`,
          409,
        );
      }

      if (alreadyReservedDiscount > safeItemDiscount) {
        throw createServiceError(
          "Previously reserved discounts exceed the original item discount.",
          409,
        );
      }

      // 7. Calculate the remaining discount allocation.
      const remainingDiscount = roundMoney(
        safeItemDiscount - alreadyReservedDiscount,
      );

      /*
       * If this request returns all remaining units, assign the
       * exact remaining discount. Otherwise, distribute the
       * remaining discount proportionally.
       *
       * This prevents rounding differences from accumulating
       * across multiple partial return requests.
       */
      const requestedDiscount =
        data.quantity === remainingQuantity
          ? remainingDiscount
          : roundMoney(
              (remainingDiscount * data.quantity) /
                remainingQuantity,
            );

      // 8. Calculate refund amount. Delivery charge is excluded.
      const requestedSubtotal = roundMoney(
        matchedItem.price * data.quantity,
      );

      const refundAmount = roundMoney(
        requestedSubtotal - requestedDiscount,
      );

      if (
        !Number.isFinite(refundAmount) ||
        refundAmount < 0 ||
        requestedDiscount < 0 ||
        requestedDiscount > requestedSubtotal
      ) {
        throw createServiceError(
          "Unable to calculate a valid refund amount.",
          409,
        );
      }

      // 9. Create Return Request in the same transaction.
      const createdReturns = await ReturnModel.create(
        [
          {
            returnNumber: generateReturnNumber(),

            order: sellerOrder.order,
            sellerOrder: sellerOrder._id,
            customer: customerObjectId,
            seller: sellerOrder.seller,
            store: sellerOrder.store,

            product: matchedItem.product,
            variant: matchedItem.variant,

            productName: matchedItem.productName,
            productImage: matchedItem.productImage,
            sku: matchedItem.sku,
            size: matchedItem.size,
            color: matchedItem.color,

            quantity: data.quantity,
            unitPrice: matchedItem.price,
            discountAmount: requestedDiscount,
            refundAmount,

            reason: data.reason,
            description: data.description,
            evidenceImages: data.evidenceImages ?? [],

            status: "pending",
          },
        ],
        { session },
      );

      const returnRequest = createdReturns[0];

      if (!returnRequest) {
        throw createServiceError(
          "Failed to create the return request.",
          500,
        );
      }

      result = {
        returnRequest,
        refundSummary: {
          unitPrice: matchedItem.price,
          quantity: data.quantity,
          subtotal: requestedSubtotal,
          discountAmount: requestedDiscount,
          refundAmount,
        },
      };
    });
  } finally {
    await session.endSession();
  }

  if (!result) {
    throw createServiceError(
      "Failed to complete the return request.",
      500,
    );
  }

  try {
    await createNotification({
      recipient: result.returnRequest.seller.toString(),
      recipientRole: "seller",
      notificationType: "return_request_submitted",
      title: "New Return Request",
      message: `A return request (${result.returnRequest.returnNumber}) has been submitted for ${result.returnRequest.productName}.`,
      relatedOrder: result.returnRequest.order.toString(),
      relatedSellerOrder: result.returnRequest.sellerOrder.toString(),
      relatedReturn: result.returnRequest._id.toString(),
    });
  } catch (notificationError) {
    console.error(
      "Failed to create return request notification:",
      notificationError,
    );
  }

  return result;
};

// Get Customer's Return Requests.
export const getCustomerReturns = async (
  customerId: string,
  page = 1,
  limit = 10,
) => {
  validateObjectId(customerId, "customer ID");

  const customerObjectId = new Types.ObjectId(customerId);

  const currentPage = Number.isFinite(page)
    ? Math.max(1, Math.floor(page))
    : 1;

  const pageLimit = Number.isFinite(limit)
    ? Math.min(50, Math.max(1, Math.floor(limit)))
    : 10;

  const skip = (currentPage - 1) * pageLimit;

  const [returns, totalReturns] = await Promise.all([
    ReturnModel.find({
      customer: customerObjectId,
    })
      .populate("product", "name image price")
      .populate("sellerOrder", "status")
      .populate("store", "storeName")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(pageLimit)
      .lean(),

    ReturnModel.countDocuments({
      customer: customerObjectId,
    }),
  ]);

  const totalPages = Math.ceil(totalReturns / pageLimit);

  return {
    returns,
    pagination: {
      totalReturns,
      currentPage,
      totalPages,
      limit: pageLimit,
      hasNextPage: currentPage < totalPages,
      hasPreviousPage: currentPage > 1,
    },
  };
};

// Get a Single Customer Return Request.
export const getCustomerReturnById = async (
  customerId: string,
  returnId: string,
) => {
  validateObjectId(customerId, "customer ID");
  validateObjectId(returnId, "return ID");

  const returnRequest = await ReturnModel.findOne({
    _id: returnId,
    customer: new Types.ObjectId(customerId),
  })
    .populate("product", "name image price")
    .populate("sellerOrder", "status")
    .populate("store", "storeName")
    .populate("reviewedBy", "name email")
    .lean();

  if (!returnRequest) {
    throw createServiceError(
      "Return request not found.",
      404,
    );
  }

  return returnRequest;
};
