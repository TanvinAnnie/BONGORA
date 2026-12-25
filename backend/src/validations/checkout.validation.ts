
import { z } from "zod";

export const checkoutSchema = z.object({
  addressId: z
    .string()
    .regex(
      /^[0-9a-fA-F]{24}$/,
      "Please provide a valid address ID"
    ),

  storeId: z
    .string()
    .regex(
      /^[0-9a-fA-F]{24}$/,
      "Please provide a valid store ID"
    )
    .optional(),

  paymentMethod: z.enum(["cod", "simulated"]),

  couponCode: z
    .string()
    .trim()
    .min(3, "Coupon code must be at least 3 characters.")
    .max(30, "Coupon code cannot exceed 30 characters.")
    .transform((value) => value.toUpperCase())
    .optional(),
});

export type CheckoutInput = z.infer<typeof checkoutSchema>;
