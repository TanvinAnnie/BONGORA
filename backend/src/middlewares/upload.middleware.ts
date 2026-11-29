
import { Request, Response, NextFunction } from "express";
import upload from "../config/multer";

const uploadProductImage = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  upload.single("image")(req, res, (error: unknown) => {
    if (error instanceof Error) {
      res.status(400).json({
        success: false,
        message: error.message,
      });
      return;
    }

    next();
  });
};

export default uploadProductImage;
