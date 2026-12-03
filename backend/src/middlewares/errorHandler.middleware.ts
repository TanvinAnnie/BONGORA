
import { ErrorRequestHandler } from "express";

const errorHandler: ErrorRequestHandler = (
  error,
  _req,
  res,
  _next
) => {
  const statusCode =
    typeof error.statusCode === "number"
      ? error.statusCode
      : 500;

  const message =
    statusCode >= 500
      ? "Internal server error."
      : error.message || "Something went wrong.";

  if (statusCode >= 500) {
    console.error("Server Error:", error);
  }

  res.status(statusCode).json({
    success: false,
    message,
  });
};

export default errorHandler;
