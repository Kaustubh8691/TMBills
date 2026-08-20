import { randomUUID } from "crypto";
import { NextFunction, Request, Response } from "express";
import { logger } from "../utils/logger";

declare global {
  namespace Express {
    interface Request {
      requestId: string;
    }
  }
}

export function requestContext(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const incoming = req.header("X-Request-ID")?.trim();
  req.requestId = incoming || randomUUID();
  res.setHeader("X-Request-ID", req.requestId);

  const started = Date.now();
  res.on("finish", () => {
    logger.info("http_request", {
      requestId: req.requestId,
      method: req.method,
      route: req.originalUrl,
      statusCode: res.statusCode,
      durationMs: Date.now() - started,
    });
  });

  next();
}
