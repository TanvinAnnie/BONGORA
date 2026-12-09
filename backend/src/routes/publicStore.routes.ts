
import { Router } from "express";
import {
  getPublicStoresController,
  getPublicStoreController,
} from "../controllers/publicStore.controller";

const router = Router();

// Public Active Stores List
router.get("/", getPublicStoresController);

// Public Store Details and Products
router.get("/:storeSlug", getPublicStoreController);

export default router;
