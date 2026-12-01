
import { z } from "zod";

const phoneRegex = /^(\+8801|01)[3-9]\d{8}$/;

export const createAddressSchema = z.object({
  recipientName: z
    .string()
    .trim()
    .min(2, "Recipient name must be at least 2 characters")
    .max(100, "Recipient name cannot exceed 100 characters"),

  phone: z
    .string()
    .trim()
    .regex(phoneRegex, "Please provide a valid Bangladeshi phone number"),

  division: z
    .string()
    .trim()
    .min(2, "Division is required")
    .max(100),

  district: z
    .string()
    .trim()
    .min(2, "District is required")
    .max(100),

  area: z
    .string()
    .trim()
    .min(2, "Area is required")
    .max(150),

  addressLine: z
    .string()
    .trim()
    .min(5, "Address must be at least 5 characters")
    .max(300, "Address cannot exceed 300 characters"),

  postalCode: z
    .string()
    .trim()
    .max(20, "Postal code cannot exceed 20 characters")
    .optional(),

  label: z
    .enum(["home", "office", "other"])
    .optional(),

  isDefault: z
    .boolean()
    .optional(),
});

export const updateAddressSchema = createAddressSchema
  .partial()
  .refine(
    (data) => Object.keys(data).length > 0,
    "At least one field is required for update"
  );

export type CreateAddressInput = z.infer<
  typeof createAddressSchema
>;

export type UpdateAddressInput = z.infer<
  typeof updateAddressSchema
>;
