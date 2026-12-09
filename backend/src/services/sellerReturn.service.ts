
import mongoose, { Types } from "mongoose";

import ReturnModel, {
  type ReturnStatus,
} from "../models/Return";
import { createNotification } from "./notification.service";

// Create application errors with HTTP status codes.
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

// Validate MongoDB ObjectIds.
const validateObjectId = (
  id: string,
  fieldName: string,
): void => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw createServiceError(`Invalid ${fieldName}.`, 400);
  }
};

// Seller Return Request filters.
const SELLER_RETURN_STATUSES: ReturnStatus[] = [
  "pending",
  "approved",
  "rejected",
  "received",
  "refunded",
  "cancelled",
];

// Get Seller's Return Requests.
export const getSellerReturns = async (
  sellerId: string,
  page = 1,
  limit = 10,
  status?: string,
) => {
  validateObjectId(sellerId, "seller ID");

  const sellerObjectId = new Types.ObjectId(sellerId);

  const currentPage = Number.isFinite(page)
    ? Math.max(1, Math.floor(page))
    : 1;

  const pageLimit = Number.isFinite(limit)
    ? Math.min(50, Math.max(1, Math.floor(limit)))
    : 10;

  if (
    status &&
    !SELLER_RETURN_STATUSES.includes(status as ReturnStatus)
  ) {
    throw createServiceError(
      "Invalid return status filter.",
      400,
    );
  }

  const filter: {
    seller: Types.ObjectId;
    status?: ReturnStatus;
  } = {
    seller: sellerObjectId,
  };

  if (status) {
    filter.status = status as ReturnStatus;
  }

  const skip = (currentPage - 1) * pageLimit;

  const [returns, totalReturns] = await Promise.all([
    ReturnModel.find(filter)
      .populate("product", "name image price")
      .populate("customer", "name email")
      .populate("sellerOrder", "status")
      .populate("store", "storeName")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(pageLimit)
      .lean(),

    ReturnModel.countDocuments(filter),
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

// Get a Single Seller Return Request.
export const getSellerReturnById = async (
  sellerId: string,
  returnId: string,
) => {
  validateObjectId(sellerId, "seller ID");
  validateObjectId(returnId, "return ID");

  const sellerObjectId = new Types.ObjectId(sellerId);

  const returnRequest = await ReturnModel.findOne({
    _id: returnId,
    seller: sellerObjectId,
  })
    .populate("product", "name image price")
    .populate("customer", "name email")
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

// Review Seller Return Request.
export const reviewSellerReturn = async (
  sellerId: string,
  returnId: string,
  data: {
    status: "approved" | "rejected";
    sellerNote?: string;
  },
) => {
  validateObjectId(sellerId, "seller ID");
  validateObjectId(returnId, "return ID");

  const sellerObjectId = new Types.ObjectId(sellerId);
  const returnObjectId = new Types.ObjectId(returnId);

  if (
    data.status !== "approved" &&
    data.status !== "rejected"
  ) {
    throw createServiceError(
      "Invalid seller return decision.",
      400,
    );
  }

  const session = await mongoose.startSession();

  let updatedReturn: InstanceType<typeof ReturnModel> | null = null;

  try {
    await session.withTransaction(async () => {
      // 1. Find Return Request owned by this Seller.
      const returnRequest = await ReturnModel.findOne({
        _id: returnObjectId,
        seller: sellerObjectId,
      }).session(session);

      if (!returnRequest) {
        throw createServiceError(
          "Return request not found.",
          404,
        );
      }

      // 2. Seller can review only pending requests.
      if (returnRequest.status !== "pending") {
        throw createServiceError(
          `This return request has already been reviewed. Current status: ${returnRequest.status}.`,
          409,
        );
      }

      // 3. Update Return Request.
      returnRequest.status = data.status;

      returnRequest.sellerNote =
        data.sellerNote?.trim() || undefined;

      returnRequest.reviewedBy = sellerObjectId;
      returnRequest.reviewedAt = new Date();

      await returnRequest.save({ session });

      updatedReturn = returnRequest;
    });

    if (!updatedReturn) {
      throw createServiceError(
        "Unable to update return request.",
        500,
      );
    }

    const reviewedReturn = updatedReturn as InstanceType<typeof ReturnModel>;

    try {
      await createNotification({
        recipient: reviewedReturn.customer.toString(),
        recipientRole: "customer",
        notificationType: "return_request_updated",
        title: `Return Request ${data.status === "approved" ? "Approved" : "Rejected"}`,
        message: `Your return request (${reviewedReturn.returnNumber}) has been ${data.status} by the seller.`,
        relatedOrder: reviewedReturn.order.toString(),
        relatedSellerOrder: reviewedReturn.sellerOrder.toString(),
        relatedReturn: reviewedReturn._id.toString(),
      });
    } catch (notificationError) {
      console.error(
        "Failed to create seller return review notification:",
        notificationError,
      );
    }

    return reviewedReturn;
  } finally {
    await session.endSession();
  }
};
