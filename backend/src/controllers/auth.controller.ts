
import { Request, Response } from "express";
import {
  registerUser,
  loginUser,
  updateUserProfile,
  resetPasswordWithRecoverySecret,
  updateRecoverySecret,
  changeUserPassword,
} from "../services/auth.service";
import {
  registerSchema,
  updateProfileSchema,
  forgotPasswordSchema,
  setRecoverySecretSchema,
  changePasswordSchema,
} from "../validations/auth.validation";
import { loginSchema } from "../validations/login.validation";
import { AuthRequest } from "../middlewares/auth.middleware";
import User from "../models/User";

export const register = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const validation = registerSchema.safeParse(req.body);

    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: validation.error.flatten().fieldErrors,
      });
      return;
    }

    const user = await registerUser(validation.data);

    res.status(201).json({
      success: true,
      message: "Registration successful",
      data: user,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Registration failed";

    const statusCode =
      message === "Email or phone number already registered" ? 409 : 500;

    res.status(statusCode).json({
      success: false,
      message,
    });
  }
};

export const login = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const validation = loginSchema.safeParse(req.body);

    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: validation.error.flatten().fieldErrors,
      });
      return;
    }

    const { email, password } = validation.data;

    const result = await loginUser(email, password);

    const isProduction = process.env.NODE_ENV === "production";

    res.cookie("bongora_token", result.token, {
      httpOnly: true,
      secure: isProduction,
      sameSite: "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000,
      path: "/",
    });

    res.status(200).json({
      success: true,
      message: "Login successful",
      data: result.user,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Login failed";

    const statusCode =
      message === "Account is inactive" ? 403 : 401;

    res.status(statusCode).json({
      success: false,
      message,
    });
  }
};

// Get Logged-in User
export const getMe = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const user = await User.findById(req.user?.id);

    if (!user) {
      res.status(404).json({
        success: false,
        message: "User not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "User profile fetched successfully",
      data: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
      },
    });
  } catch {
    res.status(500).json({
      success: false,
      message: "Failed to fetch user profile",
    });
  }
};

// Update Logged-in User Profile
export const updateMe = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const validation = updateProfileSchema.safeParse(req.body);

    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: validation.error.flatten().fieldErrors,
      });
      return;
    }

    const updatedUser = await updateUserProfile(
      req.user!.id,
      validation.data
    );

    res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      data: updatedUser,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to update profile";

    const statusCode =
      message === "Invalid user ID"
        ? 400
        : message === "User not found"
        ? 404
        : message === "Phone number is already registered"
        ? 409
        : 500;

    res.status(statusCode).json({
      success: false,
      message,
    });
  }
};

// Logout
export const logout = (
  _req: Request,
  res: Response
): void => {
  res.clearCookie("bongora_token", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
  });

  res.status(200).json({
    success: true,
    message: "Logout successful",
  });
};

// Forgot Password (Public, Verified via Hashed Recovery Secret)
export const forgotPassword = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const validation = forgotPasswordSchema.safeParse(req.body);

    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: validation.error.flatten().fieldErrors,
      });
      return;
    }

    const { email, recoverySecret, newPassword } = validation.data;
    const result = await resetPasswordWithRecoverySecret(
      email,
      recoverySecret,
      newPassword
    );

    res.status(200).json({
      success: true,
      message: result.message,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Password reset failed";

    const statusCode =
      message === "Invalid email or recovery secret" ? 401 : 500;

    res.status(statusCode).json({
      success: false,
      message,
    });
  }
};

// Set / Update Recovery Secret (Authenticated)
export const setRecoverySecret = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const validation = setRecoverySecretSchema.safeParse(req.body);

    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: validation.error.flatten().fieldErrors,
      });
      return;
    }

    const result = await updateRecoverySecret(
      req.user!.id,
      validation.data.currentPassword,
      validation.data.recoverySecret
    );

    res.status(200).json({
      success: true,
      message: result.message,
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to update recovery secret";

    const statusCode =
      message === "Current password is incorrect"
        ? 401
        : message === "Invalid user ID"
        ? 400
        : message === "User not found"
        ? 404
        : 500;

    res.status(statusCode).json({
      success: false,
      message,
    });
  }
};

// Change Password (Authenticated)
export const changePassword = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const validation = changePasswordSchema.safeParse(req.body);

    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: validation.error.flatten().fieldErrors,
      });
      return;
    }

    const result = await changeUserPassword(
      req.user!.id,
      validation.data.currentPassword,
      validation.data.newPassword
    );

    res.status(200).json({
      success: true,
      message: result.message,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to change password";

    const statusCode =
      message === "Current password is incorrect"
        ? 401
        : message === "Invalid user ID"
        ? 400
        : message === "User not found"
        ? 404
        : 500;

    res.status(statusCode).json({
      success: false,
      message,
    });
  }
};
