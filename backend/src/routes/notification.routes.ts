
import { Router } from "express";
import { authenticate } from "../middlewares/auth.middleware";

import {
  getMyNotificationsController,
  getUnreadNotificationCountController,
  markNotificationAsReadController,
  markAllNotificationsAsReadController,
  deleteMyNotificationController,
} from "../controllers/notification.controller";

import {
  validateNotificationQuery,
  validateNotificationId,
} from "../validations/notification.validation";

const router = Router();

// Authentication required for all notification routes.
router.use(authenticate);

// Get unread notification count.
router.get(
  "/unread-count",
  getUnreadNotificationCountController,
);

// Mark all notifications as read.
router.patch(
  "/read-all",
  markAllNotificationsAsReadController,
);

// Get authenticated user's notifications.
router.get(
  "/",
  validateNotificationQuery,
  getMyNotificationsController,
);

// Mark a single notification as read.
router.patch(
  "/:notificationId/read",
  validateNotificationId,
  markNotificationAsReadController,
);

// Delete a notification.
router.delete(
  "/:notificationId",
  validateNotificationId,
  deleteMyNotificationController,
);

export default router;
