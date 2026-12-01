
import { z } from "zod";

export const checkoutSchema = z.object({
  addressId: z
    .string()
    .regex(
      /^[0-9a-fA-F]{24}$/,
      "Please provide a valid address ID"
    ),

  paymentMethod: z.enum(["cod", "simulated"]),
});

export type CheckoutInput = z.infer<typeof checkoutSchema>;
