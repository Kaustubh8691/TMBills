import mongoose from "mongoose";
import { config } from "./env";
import { logger } from "../utils/logger";

export async function connectDatabase(): Promise<void> {
  mongoose.set("strictQuery", true);

  mongoose.connection.on("disconnected", () => {
    logger.warn("mongo_disconnected");
  });
  mongoose.connection.on("reconnected", () => {
    logger.info("mongo_reconnected");
  });
  mongoose.connection.on("error", (err) => {
    logger.error("mongo_error", { error: err.message });
  });

  await mongoose.connect(config.mongodbUri);
  logger.info("mongo_connected", {
    uri: config.mongodbUri.replace(/\/\/([^@]+)@/, "//***@"),
  });
}

export async function disconnectDatabase(): Promise<void> {
  await mongoose.disconnect();
}
