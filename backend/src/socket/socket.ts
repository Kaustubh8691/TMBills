import { Server as HttpServer } from "http";
import { Server, Socket } from "socket.io";
import { config } from "../config/env";

let io: Server | null = null;

function roomForStore(storeId: string): string {
  return `store:${storeId}`;
}

export function initSocket(httpServer: HttpServer): Server {
  io = new Server(httpServer, {
    cors: {
      origin: config.frontendUrl,
      methods: ["GET", "POST"],
    },
  });

  io.on("connection", (socket: Socket) => {
    // Store-room authorization is intentionally outside current assignment scope
    // (no JWT / store membership). Any client can join any store:<id> room.
    socket.on("store:join", (payload: { storeId?: string }) => {
      const storeId = payload?.storeId?.trim();
      if (!storeId) return;
      socket.join(roomForStore(storeId));
    });

    socket.on("store:leave", (payload: { storeId?: string }) => {
      const storeId = payload?.storeId?.trim();
      if (!storeId) return;
      socket.leave(roomForStore(storeId));
    });
  });

  return io;
}

export function closeSocket(): void {
  if (!io) return;
  io.close();
  io = null;
}

export function emitOrderCreated(order: {
  store_id: string;
  [k: string]: unknown;
}): void {
  if (!io) return;
  io.to(roomForStore(order.store_id)).emit("order:created", order);
}

export function emitOrderStatusUpdated(order: {
  store_id: string;
  [k: string]: unknown;
}): void {
  if (!io) return;
  io.to(roomForStore(order.store_id)).emit("order:status_updated", order);
}
