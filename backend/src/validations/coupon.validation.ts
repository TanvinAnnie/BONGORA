
import { z } from "zod";

const couponCodeSchema = z
  .string()
  .trim()
  .min(3, "Coupon code must be at least 3 characters.")
  .max(30, "Coupon code cannot exceed 30 characters.")
  .transform((value) => value.toUpperCase());

const createCouponSchema = z
  .object({
    code: couponCodeSchema,

    description: z
      .string()
      .trim()
      .max(250, "Description cannot exceed 250 characters.")
      .optional(),

    discountType: z.enum(["percentage", "fixed"]),

    discountValue: z
      .number()
      .positive("Discount value must be greater than 0."),

    maxDiscountAmount: z.number().nonnegative().optional(),

    minOrderAmount: z.number().nonnegative().default(0),

    applicability: z.enum(["all", "specific_products"]).default("all"),

    eligibleProducts: z.array(z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid product ID.")).default([]),

    usageLimit: z.number().int().positive(),

    perUserLimit: z.number().int().positive().default(1),

    startsAt: z.coerce.date(),

    expiresAt: z.coerce.date(),

    isActive: z.boolean().default(true),
  })
  .superRefine((data, ctx) => {
    if (
      data.discountType === "percentage" &&
      data.discountValue > 100
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["discountValue"],
        message: "Percentage discount cannot exceed 100%.",
      });
    }

    if (
      data.discountType === "fixed" &&
      data.maxDiscountAmount !== undefined
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["maxDiscountAmount"],
        message: "Maximum discount cap is only applicable to percentage discounts.",
      });
    }

    if (
      data.applicability === "specific_products" &&
      data.eligibleProducts.length === 0
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["eligibleProducts"],
        message: "Select at least one eligible product.",
      });
    }

    if (
      data.applicability === "all" &&
      data.eligibleProducts.length > 0
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["eligibleProducts"],
        message: "Eligible products must be empty when applicability is all.",
      });
    }

    if (data.expiresAt <= data.startsAt) {
      ctx.addIssue({
        code: "custom",
        path: ["expiresAt"],
        message: "Expiry date must be later than the start date.",
      });
    }
  });

const updateCouponSchema = z
  .object({
    code: couponCodeSchema.optional(),

    description: z
      .string()
      .trim()
      .max(250, "Description cannot exceed 250 characters.")
      .optional(),

    discountType: z.enum(["percentage", "fixed"]).optional(),

    discountValue: z.number().positive().optional(),

    maxDiscountAmount: z.number().nonnegative().nullable().optional(),

    minOrderAmount: z.number().nonnegative().optional(),

    applicability: z.enum(["all", "specific_products"]).optional(),

    eligibleProducts: z
      .array(z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid product ID."))
      .optional(),

    usageLimit: z.number().int().positive().optional(),

    perUserLimit: z.number().int().positive().optional(),

    startsAt: z.coerce.date().optional(),

    expiresAt: z.coerce.date().optional(),

    isActive: z.boolean().optional(),
  })
  .refine(
    (data) => Object.keys(data).length > 0,
    "At least one field is required to update a coupon."
  );

const validateCouponSchema = z.object({
  code: couponCodeSchema,
});

export {
  createCouponSchema,
  updateCouponSchema,
  validateCouponSchema,
};

export type CreateCouponInput = z.infer<typeof createCouponSchema>;
export type UpdateCouponInput = z.infer<typeof updateCouponSchema>;
export type ValidateCouponInput = z.infer<typeof validateCouponSchema>;
