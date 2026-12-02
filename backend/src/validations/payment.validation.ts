
import { z } from "zod";

export const simulatePaymentSchema = z.object({
  outcome: z.enum(["success", "failure"], {
    message: "Outcome must be success or failure.",
  }),
});

export type SimulatePaymentInput = z.infer<
  typeof simulatePaymentSchema
>;
