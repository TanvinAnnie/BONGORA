
import { Response } from "express";
import { AuthRequest } from "../middlewares/auth.middleware";
import { validateCheckout } from "../services/checkout.service";

// Validate Checkout
export const validateCheckoutController = async (
  req: AuthRequest,
  res: Response
) => {
  try {
    const checkoutSummary = await validateCheckout(
      req.user!.id,
      req.body
    );

    return res.status(200).json({
      success: true,
      message: "Checkout validated successfully",
      data: checkoutSummary,
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Unable to validate checkout",
    });
  }
};
