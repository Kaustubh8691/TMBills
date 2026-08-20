import { NextFunction, Request, Response, RequestHandler } from "express";

/**
 * Wraps an async route handler so thrown errors are forwarded to Express
 * error middleware rather than causing unhandled rejections.
 */
export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<void>
): RequestHandler {
  return (req, res, next) => {
    fn(req, res, next).catch(next);
  };
}
