
import { z } from "zod";

export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(100),

  email: z
    .string()
    .trim()
    .email("Invalid email address")
    .transform((value) => value.toLowerCase()),

  phone: z
    .string()
    .trim()
    .regex(/^01[3-9]\d{8}$/, "Invalid Bangladeshi phone number"),

  password: z
    .string()
    .min(8, "Password must be at least 8 characters"),

  recoverySecret: z
    .string()
    .trim()
    .min(4, "Recovery secret must be at least 4 characters")
    .max(100, "Recovery secret cannot exceed 100 characters")
    .optional(),
});

export type RegisterInput = z.infer<typeof registerSchema>;

export const updateProfileSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Name must be at least 2 characters")
      .max(100)
      .optional(),

    phone: z
      .string()
      .trim()
      .regex(/^01[3-9]\d{8}$/, "Invalid Bangladeshi phone number")
      .optional(),
  })
  .refine(
    (data) => data.name !== undefined || data.phone !== undefined,
    {
      message: "At least one field (name or phone) must be provided",
    }
  );

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;

export const forgotPasswordSchema = z
  .object({
    email: z
      .string()
      .trim()
      .email("Invalid email address")
      .transform((value) => value.toLowerCase()),

    recoverySecret: z
      .string()
      .trim()
      .min(4, "Recovery secret must be at least 4 characters")
      .max(100, "Recovery secret cannot exceed 100 characters"),

    newPassword: z
      .string()
      .min(8, "Password must be at least 8 characters"),

    confirmPassword: z
      .string()
      .min(1, "Please confirm your new password"),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;

export const setRecoverySecretSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  recoverySecret: z
    .string()
    .trim()
    .min(4, "Recovery secret must be at least 4 characters")
    .max(100, "Recovery secret cannot exceed 100 characters"),
});

export type SetRecoverySecretInput = z.infer<typeof setRecoverySecretSchema>;

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required"),
    newPassword: z
      .string()
      .min(8, "Password must be at least 8 characters"),
    confirmPassword: z
      .string()
      .min(1, "Please confirm your new password"),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
