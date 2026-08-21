import http from "http";
import app from "./app";
import { config } from "./config/env";
import { connectDatabase, disconnectDatabase } from "./config/database";
import { closeSocket, initSocket } from "./socket/socket";
import {
  startArchiveScheduler,
  stopArchiveScheduler,
} from "./jobs/archive.job";
import { logger } from "./utils/logger";

async function startServer(): Promise<void> {
  await connectDatabase();

  const server = http.createServer(app);
  initSocket(server);
  startArchiveScheduler();

  server.listen(config.port, () => {
    logger.info("server_started", {
      env: config.nodeEnv,
      port: config.port,
    });
  });

  server.on("error", (err) => {
    logger.error("server_fatal", { error: err.message });
    process.exit(1);
  });

  const shutdown = async (signal: string) => {
    logger.info("shutdown_started", { signal });
    stopArchiveScheduler();
    server.close(async () => {
      closeSocket();
      await disconnectDatabase();
      logger.info("shutdown_complete");
      process.exit(0);
    });

    setTimeout(() => {
      logger.error("shutdown_timeout");
      process.exit(1);
    }, 10_000).unref();
  };

  process.on("SIGTERM", () => {
    void shutdown("SIGTERM");
  });
  process.on("SIGINT", () => {
    void shutdown("SIGINT");
  });
}

startServer().catch((err) => {
  logger.error("startup_failed", {
    error: err instanceof Error ? err.message : String(err),
  });
  process.exit(1);
});
