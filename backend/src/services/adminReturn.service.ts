
import mongoose, { Types } from "mongoose";
import Return, {
  IReturn,
  ReturnStatus,
} from "../models/Return";
import { adjustCommissionForRefund } from "./commission.service";
import { createNotification } from "./notification.service";

interface AdminReturnFilters {
  page?: number;
  limit?: number;
  status?: string;
  sellerId?: string;
  customerId?: string;
  productId?: string;
}

interface NormalizedPagination {
  page: number;
  limit: number;
  skip: number;
}

const createServiceError = (message: string, statusCode: number) => {
  const error = new Error(message) as Error & {
    statusCode: number;
  };

  error.statusCode = statusCode;
  return error;
};

const normalizePagination = (
  page?: number,
  limit?: number,
): NormalizedPagination => {
  const normalizedPage = Math.max(
    1,
    Number.isInteger(page) ? Number(page) : 1,
  );

  const normalizedLimit = Math.min(
    100,
    Math.max(1, Number.isInteger(limit) ? Number(limit) : 10),
  );

  return {
    page: normalizedPage,
    limit: normalizedLimit,
    skip: (normalizedPage - 1) * normalizedLimit,
  };
};

const validateObjectId = (id: string, fieldName: string): void => {
  if (!Types.ObjectId.isValid(id)) {
    throw createServiceError(`Invalid ${fieldName}.`, 400);
  }
};

const populateReturn = (query: any) => {
  return query
    .populate("order")
    .populate("sellerOrder")
    .populate("customer")
    .populate("seller")
    .populate("store")
    .populate("product")
    .populate("variant")
    .populate("reviewedBy")
    .populate("adminReviewedBy");
};

/**
 * Get all return requests for Admin.
 */
export const getAllAdminReturns = async (
  filters: AdminReturnFilters = {},
) => {
  const { page, limit, skip } = normalizePagination(
    filters.page,
    filters.limit,
  );

  const queryFilter: Record<string, unknown> = {};

  if (filters.status) {
    const validStatuses: ReturnStatus[] = [
      "pending",
      "approved",
      "rejected",
      "received",
      "refunded",
      "cancelled",
    ];

    if (!validStatuses.includes(filters.status as ReturnStatus)) {
      throw createServiceError("Invalid return status filter.", 400);
    }

    queryFilter.status = filters.status;
  }

  if (filters.sellerId) {
    validateObjectId(filters.sellerId, "seller ID");
    queryFilter.seller = new Types.ObjectId(filters.sellerId);
  }

  if (filters.customerId) {
    validateObjectId(filters.customerId, "customer ID");
    queryFilter.customer = new Types.ObjectId(filters.customerId);
  }

  if (filters.productId) {
    validateObjectId(filters.productId, "product ID");
    queryFilter.product = new Types.ObjectId(filters.productId);
  }

  const [returns, total] = await Promise.all([
    populateReturn(
      Return.find(queryFilter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
    ),
    Return.countDocuments(queryFilter),
  ]);

  return {
    returns,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
};

/**
 * Get a single return request by ID.
 */
export const getAdminReturnById = async (
  returnId: string,
) => {
  validateObjectId(returnId, "return ID");

  const returnRequest = await populateReturn(
    Return.findById(returnId),
  );

  if (!returnRequest) {
    throw createServiceError("Return request not found.", 404);
  }

  return returnRequest;
};

/**
 * Update return status by Admin.
 *
 * Allowed transitions:
 * approved -> received
 * received -> refunded
 */
export const updateAdminReturnStatus = async (
  returnId: string,
  adminId: string,
  data: {
    status: "received" | "refunded";
    adminNote?: string;
  },
): Promise<IReturn> => {
  validateObjectId(returnId, "return ID");
  validateObjectId(adminId, "admin ID");

  if (!["received", "refunded"].includes(data.status)) {
    throw createServiceError("Invalid admin return status.", 400);
  }

  const expectedStatus: ReturnStatus =
    data.status === "received" ? "approved" : "received";

  const session = await mongoose.startSession();

  let updatedReturn: IReturn | null = null;

  try {
    await session.withTransaction(async () => {
      const existingReturn = await Return.findById(returnId)
        .session(session);

      if (!existingReturn) {
        throw createServiceError("Return request not found.", 404);
      }

      if (existingReturn.status !== expectedStatus) {
        throw createServiceError(
          data.status === "received"
            ? "Only seller-approved return requests can be marked as received."
            : "Only received return requests can be marked as refunded.",
          409,
        );
      }

      // Adjust commission BEFORE changing Return status.
      // At this point, returnRequest.status is still "received".
      if (data.status === "refunded") {
        await adjustCommissionForRefund(
          existingReturn,
          adminId,
          session,
        );
      }

      const now = new Date();

      const updateFields: Record<string, unknown> = {
        status: data.status,
        adminReviewedBy: new Types.ObjectId(adminId),
        adminReviewedAt: now,
      };

      if (data.adminNote !== undefined) {
        updateFields.adminNote = data.adminNote;
      }

      if (data.status === "received") {
        updateFields.receivedAt = now;
      }

      if (data.status === "refunded") {
        updateFields.refundedAt = now;
      }

      const result = await Return.findOneAndUpdate(
        {
          _id: new Types.ObjectId(returnId),
          status: expectedStatus,
        },
        {
          $set: updateFields,
        },
        {
          new: true,
          runValidators: true,
          session,
        },
      );

      if (!result) {
        throw createServiceError(
          "Return status has changed. Please refresh and try again.",
          409,
        );
      }

      updatedReturn = result;
    });

    if (!updatedReturn) {
      throw createServiceError(
        "Unable to update return request.",
        500,
      );
    }

    const finalReturn = updatedReturn as IReturn;

    try {
      const tasks: Promise<unknown>[] = [
        createNotification({
          recipient: finalReturn.customer.toString(),
          recipientRole: "customer",
          notificationType: "return_request_updated",
          title: `Return Request ${data.status === "refunded" ? "Refunded" : "Received"}`,
          message: `Your return request (${finalReturn.returnNumber}) has been marked as ${data.status}.`,
          relatedOrder: finalReturn.order.toString(),
          relatedSellerOrder: finalReturn.sellerOrder.toString(),
          relatedReturn: finalReturn._id.toString(),
        }),
      ];

      if (data.status === "refunded") {
        tasks.push(
          createNotification({
            recipient: finalReturn.seller.toString(),
            recipientRole: "seller",
            notificationType: "commission_adjusted",
            title: "Commission Adjusted for Refund",
            message: `Commission was adjusted for refunded return ${finalReturn.returnNumber}.`,
            relatedOrder: finalReturn.order.toString(),
            relatedSellerOrder: finalReturn.sellerOrder.toString(),
            relatedReturn: finalReturn._id.toString(),
          }),
        );
      }

      await Promise.allSettled(tasks);
    } catch (notificationError) {
      console.error(
        "Failed to create admin return notifications:",
        notificationError,
      );
    }

    return finalReturn;
  } finally {
    await session.endSession();
  }
};
