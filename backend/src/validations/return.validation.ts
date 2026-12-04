
import { z } from "zod";

const objectIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid ID");

export const createReturnSchema = z
  .object({
    sellerOrderId: objectIdSchema,

    productId: objectIdSchema,

    variantId: objectIdSchema,

    quantity: z
      .number()
      .int("Quantity must be a whole number")
      .min(1, "Return quantity must be at least 1"),

    reason: z.enum([
      "defective",
      "wrong_item",
      "wrong_size",
      "not_as_described",
      "quality_issue",
      "other",
    ]),

    description: z
      .string()
      .trim()
      .max(1000, "Description cannot exceed 1000 characters")
      .optional(),

    evidenceImages: z
      .array(z.string().url("Invalid evidence image URL"))
      .max(5, "Maximum 5 evidence images are allowed")
      .optional(),
  })
  .strict();

export const sellerReviewReturnSchema = z
  .object({
    status: z.enum(["approved", "rejected"]),

    sellerNote: z
      .string()
      .trim()
      .max(500, "Seller note cannot exceed 500 characters")
      .optional(),
  })
  .strict();

export const adminReviewReturnSchema = z
  .object({
    status: z.enum(["approved", "rejected", "received", "refunded"]),

    adminNote: z
      .string()
      .trim()
      .max(500, "Admin note cannot exceed 500 characters")
      .optional(),
  })
  .strict();
