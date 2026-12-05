
import {
  Request,
  Response,
  NextFunction,
  RequestHandler,
} from "express";
import { z } from "zod";

// Notification pagination query schema.
const notificationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(50).optional(),
});

// MongoDB ObjectId validation schema.
const notificationIdSchema = z.object({
  notificationId: z
    .string()
    .regex(/^[0-9a-fA-F]{24}$/, "Invalid notification ID"),
});

// Validate notification pagination query.
export const validateNotificationQuery: RequestHandler = (
  req: Request,
  res: Response,
  next: NextFunction,
): void => {
  const result = notificationQuerySchema.safeParse(req.query);

  if (!result.success) {
    res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: result.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      })),
    });

    return;
  }

  next();
};

// Validate notification ID parameter.
export const validateNotificationId: RequestHandler = (
  req: Request,
  res: Response,
  next: NextFunction,
): void => {
  const result = notificationIdSchema.safeParse(req.params);

  if (!result.success) {
    res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: result.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      })),
    });

    return;
  }

  next();
};
