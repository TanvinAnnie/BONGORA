
import { Router } from "express";

import {
  authenticate,
  AuthRequest,
} from "../middlewares/auth.middleware";

import { validate } from "../middlewares/validation.middleware";

import {
  createAddressSchema,
  updateAddressSchema,
} from "../validations/address.validation";

import {
  createAddressController,
  getMyAddressesController,
  getAddressByIdController,
  updateAddressController,
  setDefaultAddressController,
  deleteAddressController,
} from "../controllers/address.controller";

const router = Router();

// Customer-only authorization
router.use(authenticate, (req: AuthRequest, res, next) => {
  if (req.user?.role !== "customer") {
    res.status(403).json({
      success: false,
      message: "Only customers can manage delivery addresses",
    });
    return;
  }

  next();
});

// Create Address
router.post(
  "/",
  validate(createAddressSchema),
  createAddressController
);

// Get All Customer Addresses
router.get("/", getMyAddressesController);

// Get Single Address
router.get("/:addressId", getAddressByIdController);

// Update Address
router.patch(
  "/:addressId",
  validate(updateAddressSchema),
  updateAddressController
);

// Set Default Address
router.patch(
  "/:addressId/default",
  setDefaultAddressController
);

// Delete Address
router.delete("/:addressId", deleteAddressController);

export default router;
