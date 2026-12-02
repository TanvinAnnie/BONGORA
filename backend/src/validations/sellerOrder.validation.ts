
import { z } from "zod";

export const sellerOrderStatusSchema = z.object({
  status: z.enum([
    "confirmed",
    "processing",
    "shipped",
    "delivered",
    "cancelled",
  ]),
  note: z
    .string()
    .trim()
    .max(300, "Note cannot exceed 300 characters")
    .optional(),
});

export type SellerOrderStatusInput = z.infer<
  typeof sellerOrderStatusSchema
>;
