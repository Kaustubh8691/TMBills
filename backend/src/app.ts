import express from "express";
import helmet from "helmet";
import cors from "cors";
import { config } from "./config/env";
import healthRoutes from "./routes/health.routes";
import orderRoutes from "./routes/order.routes";
import archiveRoutes from "./routes/archive.routes";
import analyticsRoutes from "./routes/analytics.routes";
import catalogRoutes from "./routes/catalog.routes";
import { notFoundHandler } from "./middleware/notFound.middleware";
import { errorHandler } from "./middleware/error.middleware";
import { requestContext } from "./middleware/requestContext.middleware";

const app = express();

app.use(helmet());
app.use(
  cors({
    origin: config.frontendUrl,
    methods: ["GET", "POST", "PATCH", "DELETE"],
    allowedHeaders: [
      "Content-Type",
      "Authorization",
      "Idempotency-Key",
      "X-Request-ID",
    ],
  })
);
app.use(express.json());
app.use(requestContext);

app.use("/", healthRoutes);

app.use("/orders", orderRoutes);
app.use("/archive-old-orders", archiveRoutes);
app.use("/analytics", analyticsRoutes);
app.use("/catalog", catalogRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
