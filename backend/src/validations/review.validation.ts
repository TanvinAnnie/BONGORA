
import { z } from "zod";

export const createReviewSchema = z.object({
  body: z
    .object({
      productId: z
        .string()
        .regex(/^[0-9a-fA-F]{24}$/, "Invalid product ID"),

      sellerOrderId: z
        .string()
        .regex(/^[0-9a-fA-F]{24}$/, "Invalid seller order ID"),

      rating: z
        .number()
        .int("Rating must be a whole number")
        .min(1, "Rating must be at least 1")
        .max(5, "Rating cannot exceed 5"),

      comment: z
        .string()
        .trim()
        .min(3, "Comment must be at least 3 characters")
        .max(1000, "Comment cannot exceed 1000 characters"),
    })
    .strict(),
});

export const moderateReviewSchema = z.object({
  body: z
    .object({
      status: z.enum(["approved", "rejected"]),

      moderationNote: z
        .string()
        .trim()
        .max(500, "Moderation note cannot exceed 500 characters")
        .optional(),
    })
    .strict(),
});
