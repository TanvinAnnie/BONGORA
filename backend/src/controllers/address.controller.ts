
import { Response } from "express";
import { AuthRequest } from "../middlewares/auth.middleware";

import {
  createAddress,
  getMyAddresses,
  getAddressById,
  updateAddress,
  setDefaultAddress,
  deleteAddress,
} from "../services/address.service";

// Safely get Address ID from route parameters
const getAddressId = (req: AuthRequest): string => {
  const addressId = req.params.addressId;

  if (typeof addressId !== "string" || !addressId.trim()) {
    throw new Error("Invalid address ID");
  }

  return addressId;
};

// Create Address
export const createAddressController = async (
  req: AuthRequest,
  res: Response
) => {
  try {
    const address = await createAddress(
      req.user!.id,
      req.body
    );

    return res.status(201).json({
      success: true,
      message: "Address created successfully",
      data: address,
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Unable to create address",
    });
  }
};

// Get All Customer Addresses
export const getMyAddressesController = async (
  req: AuthRequest,
  res: Response
) => {
  try {
    const addresses = await getMyAddresses(req.user!.id);

    return res.status(200).json({
      success: true,
      message: "Addresses retrieved successfully",
      data: addresses,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Unable to retrieve addresses",
    });
  }
};

// Get Single Address
export const getAddressByIdController = async (
  req: AuthRequest,
  res: Response
) => {
  try {
    const address = await getAddressById(
      req.user!.id,
      getAddressId(req)
    );

    return res.status(200).json({
      success: true,
      message: "Address retrieved successfully",
      data: address,
    });
  } catch (error) {
    return res.status(404).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Address not found",
    });
  }
};

// Update Address
export const updateAddressController = async (
  req: AuthRequest,
  res: Response
) => {
  try {
    const address = await updateAddress(
      req.user!.id,
      getAddressId(req),
      req.body
    );

    return res.status(200).json({
      success: true,
      message: "Address updated successfully",
      data: address,
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Unable to update address",
    });
  }
};

// Set Default Address
export const setDefaultAddressController = async (
  req: AuthRequest,
  res: Response
) => {
  try {
    const address = await setDefaultAddress(
      req.user!.id,
      getAddressId(req)
    );

    return res.status(200).json({
      success: true,
      message: "Default address updated successfully",
      data: address,
    });
  } catch (error) {
    return res.status(404).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Unable to set default address",
    });
  }
};

// Delete Address
export const deleteAddressController = async (
  req: AuthRequest,
  res: Response
) => {
  try {
    const result = await deleteAddress(
      req.user!.id,
      getAddressId(req)
    );

    return res.status(200).json({
      success: true,
      message: result.message,
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Unable to delete address",
    });
  }
};
