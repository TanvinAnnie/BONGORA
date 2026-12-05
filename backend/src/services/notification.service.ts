
import mongoose, { Types } from "mongoose";
import Notification, {
  NotificationRecipientRole,
  NotificationType,
} from "../models/Notification";

interface NotificationQueryOptions {
  page?: number;
  limit?: number;
}

interface CreateNotificationInput {
  recipient: string;
  recipientRole: NotificationRecipientRole;
  notificationType: NotificationType;
  title: string;
  message: string;

  relatedOrder?: string;
  relatedSellerOrder?: string;
  relatedSellerApplication?: string;
  relatedReturn?: string;
  relatedPayment?: string;
  relatedReview?: string;
  relatedCommission?: string;
}

const getPagination = (options: NotificationQueryOptions) => {
  const page = Math.max(1, Number(options.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(options.limit) || 10));

  return {
    page,
    limit,
    skip: (page - 1) * limit,
  };
};

const validateObjectId = (id: string, fieldName: string) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new Error(`Invalid ${fieldName}`);
  }
};

const validateOptionalReferences = (
  input: CreateNotificationInput,
) => {
  const references = [
    ["related order ID", input.relatedOrder],
    ["related seller order ID", input.relatedSellerOrder],
    ["related seller application ID", input.relatedSellerApplication],
    ["related return ID", input.relatedReturn],
    ["related payment ID", input.relatedPayment],
    ["related review ID", input.relatedReview],
    ["related commission ID", input.relatedCommission],
  ] as const;

  for (const [fieldName, value] of references) {
    if (value !== undefined) {
      validateObjectId(value, fieldName);
    }
  }
};

// Create a notification.
export const createNotification = async (
  input: CreateNotificationInput,
) => {
  validateObjectId(input.recipient, "recipient ID");
  validateOptionalReferences(input);

  const notification = await Notification.create({
    recipient: new Types.ObjectId(input.recipient),
    recipientRole: input.recipientRole,
    notificationType: input.notificationType,
    title: input.title,
    message: input.message,

    ...(input.relatedOrder && {
      relatedOrder: new Types.ObjectId(input.relatedOrder),
    }),

    ...(input.relatedSellerOrder && {
      relatedSellerOrder: new Types.ObjectId(input.relatedSellerOrder),
    }),

    ...(input.relatedSellerApplication && {
      relatedSellerApplication: new Types.ObjectId(
        input.relatedSellerApplication,
      ),
    }),

    ...(input.relatedReturn && {
      relatedReturn: new Types.ObjectId(input.relatedReturn),
    }),

    ...(input.relatedPayment && {
      relatedPayment: new Types.ObjectId(input.relatedPayment),
    }),

    ...(input.relatedReview && {
      relatedReview: new Types.ObjectId(input.relatedReview),
    }),

    ...(input.relatedCommission && {
      relatedCommission: new Types.ObjectId(input.relatedCommission),
    }),
  });

  return notification;
};

// Get notifications of the authenticated user.
export const getMyNotifications = async (
  recipientId: string,
  options: NotificationQueryOptions = {},
) => {
  validateObjectId(recipientId, "recipient ID");

  const { page, limit, skip } = getPagination(options);

  const filter = {
    recipient: recipientId,
  };

  const [notifications, totalNotifications, unreadNotifications] =
    await Promise.all([
      Notification.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),

      Notification.countDocuments(filter),

      Notification.countDocuments({
        ...filter,
        isRead: false,
      }),
    ]);

  return {
    notifications,
    unreadNotifications,
    pagination: {
      currentPage: page,
      totalPages: Math.ceil(totalNotifications / limit),
      totalNotifications,
      limit,
      hasNextPage: page * limit < totalNotifications,
      hasPreviousPage: page > 1,
    },
  };
};

// Get unread notification count.
export const getUnreadNotificationCount = async (
  recipientId: string,
) => {
  validateObjectId(recipientId, "recipient ID");

  const unreadCount = await Notification.countDocuments({
    recipient: recipientId,
    isRead: false,
  });

  return {
    unreadCount,
  };
};

// Mark a single notification as read.
export const markNotificationAsRead = async (
  recipientId: string,
  notificationId: string,
) => {
  validateObjectId(recipientId, "recipient ID");
  validateObjectId(notificationId, "notification ID");

  const notification = await Notification.findOne({
    _id: notificationId,
    recipient: recipientId,
  });

  if (!notification) {
    throw new Error("Notification not found");
  }

  if (!notification.isRead) {
    notification.isRead = true;
    notification.readAt = new Date();

    await notification.save();
  }

  return notification;
};

// Mark all notifications as read.
export const markAllNotificationsAsRead = async (
  recipientId: string,
) => {
  validateObjectId(recipientId, "recipient ID");

  const result = await Notification.updateMany(
    {
      recipient: recipientId,
      isRead: false,
    },
    {
      $set: {
        isRead: true,
        readAt: new Date(),
      },
    },
  );

  return {
    modifiedCount: result.modifiedCount,
  };
};

// Delete a notification belonging to the authenticated user.
export const deleteMyNotification = async (
  recipientId: string,
  notificationId: string,
) => {
  validateObjectId(recipientId, "recipient ID");
  validateObjectId(notificationId, "notification ID");

  const result = await Notification.deleteOne({
    _id: notificationId,
    recipient: recipientId,
  });

  if (result.deletedCount === 0) {
    throw new Error("Notification not found");
  }

  return {
    message: "Notification deleted successfully",
  };
};
