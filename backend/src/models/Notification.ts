
import mongoose, { Document, Schema, Types } from "mongoose";

export type NotificationRecipientRole =
  | "customer"
  | "seller"
  | "admin";

export type NotificationType =
  | "seller_application_submitted"
  | "seller_application_approved"
  | "seller_application_rejected"
  | "new_order"
  | "order_status_updated"
  | "payment_status_updated"
  | "return_request_submitted"
  | "return_request_updated"
  | "review_received"
  | "commission_earned"
  | "commission_adjusted";

export interface INotification extends Document {
  recipient: Types.ObjectId;
  recipientRole: NotificationRecipientRole;
  notificationType: NotificationType;
  title: string;
  message: string;

  relatedOrder?: Types.ObjectId;
  relatedSellerOrder?: Types.ObjectId;
  relatedSellerApplication?: Types.ObjectId;
  relatedReturn?: Types.ObjectId;
  relatedPayment?: Types.ObjectId;
  relatedReview?: Types.ObjectId;
  relatedCommission?: Types.ObjectId;

  isRead: boolean;
  readAt?: Date;

  createdAt: Date;
  updatedAt: Date;
}

const notificationSchema = new Schema<INotification>(
  {
    recipient: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    recipientRole: {
      type: String,
      enum: ["customer", "seller", "admin"],
      required: true,
    },

    notificationType: {
      type: String,
      enum: [
        "seller_application_submitted",
        "seller_application_approved",
        "seller_application_rejected",
        "new_order",
        "order_status_updated",
        "payment_status_updated",
        "return_request_submitted",
        "return_request_updated",
        "review_received",
        "commission_earned",
        "commission_adjusted",
      ],
      required: true,
    },

    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150,
    },

    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000,
    },

    relatedOrder: {
      type: Schema.Types.ObjectId,
      ref: "Order",
    },

    relatedSellerOrder: {
      type: Schema.Types.ObjectId,
      ref: "SellerOrder",
    },

    relatedSellerApplication: {
      type: Schema.Types.ObjectId,
      ref: "SellerApplication",
    },

    relatedReturn: {
      type: Schema.Types.ObjectId,
      ref: "Return",
    },

    relatedPayment: {
      type: Schema.Types.ObjectId,
      ref: "Payment",
    },

    relatedReview: {
      type: Schema.Types.ObjectId,
      ref: "Review",
    },

    relatedCommission: {
      type: Schema.Types.ObjectId,
      ref: "Commission",
    },

    isRead: {
      type: Boolean,
      default: false,
      required: true,
    },

    readAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

// Recipient notification listing and unread filtering.
notificationSchema.index({
  recipient: 1,
  isRead: 1,
  createdAt: -1,
});

// Recipient notification history.
notificationSchema.index({
  recipient: 1,
  createdAt: -1,
});

const Notification = mongoose.model<INotification>(
  "Notification",
  notificationSchema,
);

export default Notification;
