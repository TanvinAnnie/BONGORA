
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import User from "../models/User";
import {
  RegisterInput,
  UpdateProfileInput,
} from "../validations/auth.validation";
import { generateToken } from "../utils/jwt";

// Customer Registration
export const registerUser = async (data: RegisterInput) => {
  const existingUser = await User.findOne({
    $or: [
      { email: data.email },
      { phone: data.phone },
    ],
  });

  if (existingUser) {
    throw new Error("Email or phone number already registered");
  }

  const hashedPassword = await bcrypt.hash(data.password, 12);
  const recoverySecretHash = data.recoverySecret
    ? await bcrypt.hash(data.recoverySecret.trim(), 12)
    : undefined;

  const user = await User.create({
    name: data.name,
    email: data.email,
    phone: data.phone,
    password: hashedPassword,
    recoverySecretHash,
    role: "customer",
  });

  return {
    id: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
  };
};

// User Login

export const loginUser = async (
  email: string,
  password: string
) => {
  const user = await User.findOne({
    email: email.toLowerCase(),
  }).select("+password");

  if (!user) {
    throw new Error("Invalid email or password");
  }

  if (!user.isActive) {
    throw new Error("Account is inactive");
  }

  const isPasswordValid = await bcrypt.compare(
    password,
    user.password
  );

  if (!isPasswordValid) {
    throw new Error("Invalid email or password");
  }

  const token = generateToken(user._id.toString());

  return {
    token,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
    },
  };
};

// Update Authenticated User Profile
export const updateUserProfile = async (
  userId: string,
  data: UpdateProfileInput
) => {
  if (!mongoose.Types.ObjectId.isValid(userId)) {
    throw new Error("Invalid user ID");
  }

  const user = await User.findById(userId);

  if (!user) {
    throw new Error("User not found");
  }

  if (data.phone !== undefined && data.phone !== user.phone) {
    const existingPhoneUser = await User.findOne({
      phone: data.phone,
      _id: { $ne: user._id },
    });

    if (existingPhoneUser) {
      throw new Error("Phone number is already registered");
    }

    user.phone = data.phone;
  }

  if (data.name !== undefined) {
    user.name = data.name;
  }

  await user.save();

  return {
    id: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
  };
};

// Reset Password Using Hashed Recovery Secret (Customer, Seller, Admin)
export const resetPasswordWithRecoverySecret = async (
  email: string,
  recoverySecret: string,
  newPassword: string
) => {
  const user = await User.findOne({
    email: email.toLowerCase().trim(),
  }).select("+recoverySecretHash +password");

  if (!user || !user.isActive || !user.recoverySecretHash) {
    throw new Error("Invalid email or recovery secret");
  }

  const isSecretValid = await bcrypt.compare(
    recoverySecret.trim(),
    user.recoverySecretHash
  );

  if (!isSecretValid) {
    throw new Error("Invalid email or recovery secret");
  }

  user.password = await bcrypt.hash(newPassword, 12);
  await user.save();

  return {
    message:
      "Password reset successful. You can now sign in with your new password.",
  };
};

// Set or Update Recovery Secret (Authenticated)
export const updateRecoverySecret = async (
  userId: string,
  currentPassword: string,
  recoverySecret: string
) => {
  if (!mongoose.Types.ObjectId.isValid(userId)) {
    throw new Error("Invalid user ID");
  }

  const user = await User.findById(userId).select("+password");

  if (!user || !user.isActive) {
    throw new Error("User not found");
  }

  const isPasswordValid = await bcrypt.compare(currentPassword, user.password);
  if (!isPasswordValid) {
    throw new Error("Current password is incorrect");
  }

  user.recoverySecretHash = await bcrypt.hash(recoverySecret.trim(), 12);
  await user.save();

  return {
    message: "Recovery secret updated successfully",
  };
};

// Change Password (Authenticated)
export const changeUserPassword = async (
  userId: string,
  currentPassword: string,
  newPassword: string
) => {
  if (!mongoose.Types.ObjectId.isValid(userId)) {
    throw new Error("Invalid user ID");
  }

  const user = await User.findById(userId).select("+password");

  if (!user || !user.isActive) {
    throw new Error("User not found");
  }

  const isPasswordValid = await bcrypt.compare(currentPassword, user.password);
  if (!isPasswordValid) {
    throw new Error("Current password is incorrect");
  }

  user.password = await bcrypt.hash(newPassword, 12);
  await user.save();

  return {
    message: "Password changed successfully",
  };
};
