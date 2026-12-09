
import mongoose from "mongoose";
import SellerApplication from "../models/SellerApplication";
import User from "../models/User";
import Store from "../models/Store";
import { SellerApplicationInput } from "../validations/seller.validation";
import { UpdateStoreInput } from "../validations/store.validation";

// Submit Seller Application
export const submitSellerApplication = async (
  userId: string,
  data: SellerApplicationInput
) => {
  if (!mongoose.Types.ObjectId.isValid(userId)) {
    throw new Error("Invalid user ID");
  }

  const user = await User.findById(userId);

  if (!user) {
    throw new Error("User not found");
  }

  if (!user.isActive) {
    throw new Error("Your account is inactive");
  }

  if (user.role !== "customer") {
    throw new Error("Only customers can apply to become sellers");
  }

  const existingApplication = await SellerApplication.findOne({
    user: userId,
    status: "pending",
  });

  if (existingApplication) {
    throw new Error("You already have a pending seller application");
  }

  const application = await SellerApplication.create({
    user: userId,
    storeName: data.storeName,
    storeDescription: data.storeDescription,
    contactPhone: data.contactPhone,
    businessAddress: data.businessAddress,
    status: "pending",
  });

  return application;
};

// Get Current User's Seller Applications
export const getMySellerApplications = async (userId: string) => {
  if (!mongoose.Types.ObjectId.isValid(userId)) {
    throw new Error("Invalid user ID");
  }

  const applications = await SellerApplication.find({
    user: userId,
  }).sort({ createdAt: -1 });

  return applications;
};

// Get Seller's Own Store
export const getMyStore = async (userId: string) => {
  if (!mongoose.Types.ObjectId.isValid(userId)) {
    throw new Error("Invalid user ID");
  }

  const store = await Store.findOne({
    owner: userId,
  });

  if (!store) {
    throw new Error("Store not found");
  }

  return store;
};

// Update Seller's Own Store
export const updateMyStore = async (
  userId: string,
  data: UpdateStoreInput
) => {
  if (!mongoose.Types.ObjectId.isValid(userId)) {
    throw new Error("Invalid user ID");
  }

  const store = await Store.findOne({
    owner: userId,
  });

  if (!store) {
    throw new Error("Store not found");
  }

  if (store.status !== "active") {
    throw new Error("Your store is suspended");
  }

  if (data.storeName !== undefined) {
    store.storeName = data.storeName;
  }

  if (data.description !== undefined) {
    store.description = data.description;
  }

  if (data.contactPhone !== undefined) {
    store.contactPhone = data.contactPhone;
  }

  if (data.businessAddress !== undefined) {
    store.businessAddress = data.businessAddress;
  }

  if (data.deliveryCharge !== undefined) {
    store.deliveryCharge = data.deliveryCharge;
  }

  if (data.logo !== undefined) {
    store.logo = data.logo || undefined;
  }

  if (data.banner !== undefined) {
    store.banner = data.banner || undefined;
  }

  await store.save();

  return store;
};
