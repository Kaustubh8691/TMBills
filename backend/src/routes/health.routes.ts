import { Router, Request, Response } from "express";
import mongoose from "mongoose";

const router = Router();

router.get("/health", (_req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: "Server is healthy",
    timestamp: new Date().toISOString(),
  });
});

router.get("/health/live", (_req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    status: "live",
  });
});

router.get("/health/ready", (_req: Request, res: Response) => {
  const ready = mongoose.connection.readyState === 1;
  res.status(ready ? 200 : 503).json({
    success: ready,
    status: ready ? "ready" : "not_ready",
    mongo: ready ? "connected" : "disconnected",
  });
});

export default router;
