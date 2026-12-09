
import { Request, Response } from "express";
import {
  getPublicStores,
  getPublicStoreBySlug,
} from "../services/publicStore.service";

// Get Public Active Stores List
export const getPublicStoresController = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const search =
      typeof req.query.search === "string" ? req.query.search : undefined;
    const page =
      typeof req.query.page === "string" ? Number(req.query.page) : undefined;
    const limit =
      typeof req.query.limit === "string" ? Number(req.query.limit) : undefined;

    const result = await getPublicStores({ search, page, limit });

    res.status(200).json({
      success: true,
      message: "Public stores fetched successfully",
      data: result,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to fetch public stores";

    const statusCode =
      message === "Invalid page number" || message === "Invalid limit"
        ? 400
        : 500;

    res.status(statusCode).json({
      success: false,
      message,
    });
  }
};

// Get Public Store Details and Published Products
export const getPublicStoreController = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { storeSlug } = req.params;

    if (!storeSlug || typeof storeSlug !== "string") {
      res.status(400).json({
        success: false,
        message: "Store slug is required",
      });
      return;
    }

    const page =
      typeof req.query.page === "string"
        ? Number(req.query.page)
        : undefined;

    const limit =
      typeof req.query.limit === "string"
        ? Number(req.query.limit)
        : undefined;

    const result = await getPublicStoreBySlug(storeSlug, {
      page,
      limit,
    });

    res.status(200).json({
      success: true,
      message: "Public store fetched successfully",
      data: result,
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to fetch public store";

    const statusCode =
      message === "Store not found" ? 404 :
      message === "Invalid page number" ||
      message === "Invalid limit" ? 400 : 500;

    res.status(statusCode).json({
      success: false,
      message,
    });
  }
};
