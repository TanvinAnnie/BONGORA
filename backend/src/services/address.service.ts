
import Address from "../models/Address";

export interface CreateAddressInput {
  recipientName: string;
  phone: string;
  division: string;
  district: string;
  area: string;
  addressLine: string;
  postalCode?: string;
  label?: "home" | "office" | "other";
  isDefault?: boolean;
}

export type UpdateAddressInput = Partial<CreateAddressInput>;

// Create Customer Address
export const createAddress = async (
  customerId: string,
  data: CreateAddressInput
) => {
  const existingAddressCount = await Address.countDocuments({
    customer: customerId,
  });

  const shouldBeDefault =
    data.isDefault === true || existingAddressCount === 0;

  if (shouldBeDefault) {
    await Address.updateMany(
      { customer: customerId, isDefault: true },
      { $set: { isDefault: false } }
    );
  }

  const address = await Address.create({
    ...data,
    customer: customerId,
    isDefault: shouldBeDefault,
  });

  return address;
};

// Get All Customer Addresses
export const getMyAddresses = async (customerId: string) => {
  const addresses = await Address.find({
    customer: customerId,
  }).sort({
    isDefault: -1,
    createdAt: -1,
  });

  return addresses;
};

// Get Single Customer Address
export const getAddressById = async (
  customerId: string,
  addressId: string
) => {
  const address = await Address.findOne({
    _id: addressId,
    customer: customerId,
  });

  if (!address) {
    throw new Error("Address not found");
  }

  return address;
};

// Update Customer Address
export const updateAddress = async (
  customerId: string,
  addressId: string,
  data: UpdateAddressInput
) => {
  const existingAddress = await Address.findOne({
    _id: addressId,
    customer: customerId,
  });

  if (!existingAddress) {
    throw new Error("Address not found");
  }

  if (data.isDefault === true) {
    await Address.updateMany(
      {
        customer: customerId,
        _id: { $ne: addressId },
        isDefault: true,
      },
      { $set: { isDefault: false } }
    );
  }

  const updatedAddress = await Address.findOneAndUpdate(
    {
      _id: addressId,
      customer: customerId,
    },
    { $set: data },
    {
      new: true,
      runValidators: true,
    }
  );

  if (!updatedAddress) {
    throw new Error("Unable to update address");
  }

  return updatedAddress;
};

// Set Default Customer Address
export const setDefaultAddress = async (
  customerId: string,
  addressId: string
) => {
  const address = await Address.findOne({
    _id: addressId,
    customer: customerId,
  });

  if (!address) {
    throw new Error("Address not found");
  }

  await Address.updateMany(
    { customer: customerId },
    { $set: { isDefault: false } }
  );

  address.isDefault = true;
  await address.save();

  return address;
};

// Delete Customer Address
export const deleteAddress = async (
  customerId: string,
  addressId: string
) => {
  const address = await Address.findOne({
    _id: addressId,
    customer: customerId,
  });

  if (!address) {
    throw new Error("Address not found");
  }

  const wasDefault = address.isDefault;

  await Address.deleteOne({
    _id: addressId,
    customer: customerId,
  });

  // Assign another address as default if the deleted address was default
  if (wasDefault) {
    const nextAddress = await Address.findOne({
      customer: customerId,
    }).sort({ createdAt: -1 });

    if (nextAddress) {
      nextAddress.isDefault = true;
      await nextAddress.save();
    }
  }

  return {
    message: "Address deleted successfully",
  };
};
