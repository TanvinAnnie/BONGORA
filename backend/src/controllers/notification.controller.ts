
import type { Response } from "express";
import type { AuthRequest } from "../middlewares/auth.middleware";

import {
  getMyNotifications,
  getUnreadNotificationCount,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  deleteMyNotification,
} from "../services/notification.service";

// Get authenticated user's notifications.
export const getMyNotificationsController = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const recipientId = req.user!.id;

    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 10;

    const result = await getMyNotifications(recipientId, {
      page,
      limit,
    });

    res.status(200).json({
      success: true,
      message: "Notifications fetched successfully",
      data: result,
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to fetch notifications";

    res.status(400).json({
      success: false,
      message,
    });
  }
};

// Get unread notification count.
export const getUnreadNotificationCountController = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const recipientId = req.user!.id;

    const result = await getUnreadNotificationCount(recipientId);

    res.status(200).json({
      success: true,
      message: "Unread notification count fetched successfully",
      data: result,
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to fetch unread notification count";

    res.status(400).json({
      success: false,
      message,
    });
  }
};

// Mark a single notification as read.
export const markNotificationAsReadController = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const recipientId = req.user!.id;
    const notificationId = req.params.notificationId;

    if (
      typeof notificationId !== "string" ||
      !notificationId.trim()
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid notification ID",
      });
      return;
    }

    const notification = await markNotificationAsRead(
      recipientId,
      notificationId,
    );

    res.status(200).json({
      success: true,
      message: "Notification marked as read successfully",
      data: notification,
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to mark notification as read";

    const statusCode =
      message === "Notification not found" ? 404 : 400;

    res.status(statusCode).json({
      success: false,
      message,
    });
  }
};

// Mark all notifications as read.
export const markAllNotificationsAsReadController = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const recipientId = req.user!.id;

    const result = await markAllNotificationsAsRead(recipientId);

    res.status(200).json({
      success: true,
      message: "All notifications marked as read successfully",
      data: result,
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to mark all notifications as read";

    res.status(400).json({
      success: false,
      message,
    });
  }
};

// Delete a notification belonging to the authenticated user.
export const deleteMyNotificationController = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const recipientId = req.user!.id;
    const notificationId = req.params.notificationId;

    if (
      typeof notificationId !== "string" ||
      !notificationId.trim()
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid notification ID",
      });
      return;
    }

    const result = await deleteMyNotification(
      recipientId,
      notificationId,
    );

    res.status(200).json({
      success: true,
      message: result.message,
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to delete notification";

    const statusCode =
      message === "Notification not found" ? 404 : 400;

    res.status(statusCode).json({
      success: false,
      message,
    });
  }
};
