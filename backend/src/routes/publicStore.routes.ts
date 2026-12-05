
import { Router } from "express";
import { getPublicStoreController } from "../controllers/publicStore.controller";

const router = Router();

// Public Store Details and Products
router.get("/:storeSlug", getPublicStoreController);

export default router;
