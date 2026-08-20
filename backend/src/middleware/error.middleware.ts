import { NextFunction, Request, Response } from "express";
import { AppError } from "../utils/AppError";
import { isDuplicateKeyError } from "../utils/mongoErrors";
import { logger } from "../utils/logger";

export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _next: NextFunction
): void {
  if (err instanceof AppError) {
    logger.warn("app_error", {
      requestId: req.requestId,
      errorCode: err.errorCode,
      statusCode: err.statusCode,
      message: err.message,
    });
    res.status(err.statusCode).json({
      success: false,
      message: err.message,
      errorCode: err.errorCode,
    });
    return;
  }

  if (isDuplicateKeyError(err)) {
    logger.warn("duplicate_key", { requestId: req.requestId });
    res.status(409).json({
      success: false,
      message: "Duplicate resource",
      errorCode: "DUPLICATE_RESOURCE",
    });
    return;
  }

  const technical = err instanceof Error ? err.message : "unknown";
  logger.error("unhandled_error", {
    requestId: req.requestId,
    error: technical,
  });

  res.status(500).json({
    success: false,
    message: "An unexpected error occurred",
    errorCode: "INTERNAL_SERVER_ERROR",
  });
}
