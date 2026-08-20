"use client";

import { useEffect, useRef } from "react";
import { io, Socket } from "socket.io-client";
import { useQueryClient } from "@tanstack/react-query";
import { Order, OrderStatus } from "@/types/order";
import { useNotifications } from "@/components/NotificationProvider";

const SOCKET_URL =
  process.env.NEXT_PUBLIC_SOCKET_URL ?? "http://localhost:4000";

function mergeOrderList(orders: Order[], incoming: Order): Order[] {
  const existingIndex = orders.findIndex((o) => o.id === incoming.id);
  if (existingIndex === -1) {
    return [incoming, ...orders];
  }

  const updated = [...orders];
  updated[existingIndex] = incoming;
  return updated;
}

export function useOrderSocket(
  storeId?: string,
  page = 1,
  limit = 10,
  status?: OrderStatus,
  search?: string
) {
  const queryClient = useQueryClient();
  const { notifyOrderCreated, notifyOrderUpdated } = useNotifications();

  const notifyOrderCreatedRef = useRef(notifyOrderCreated);
  const notifyOrderUpdatedRef = useRef(notifyOrderUpdated);
  notifyOrderCreatedRef.current = notifyOrderCreated;
  notifyOrderUpdatedRef.current = notifyOrderUpdated;

  useEffect(() => {
    if (!storeId) return;

    const socket: Socket = io(SOCKET_URL, {
      transports: ["websocket"],
      reconnection: true,
    });

    const queryKey = [
      "orders",
      storeId,
      status ?? "all",
      search ?? "",
      page,
      limit,
    ] as const;

    const handleOrderCreated = (order: Order) => {
      if (order.store_id !== storeId) return;

      notifyOrderCreatedRef.current(order);

      queryClient.setQueryData(
        queryKey,
        (
          current:
            | {
                success: boolean;
                data: Order[];
                pagination: {
                  page: number;
                  limit: number;
                  total: number;
                  totalPages: number;
                };
              }
            | undefined
        ) => {
          if (!current) return current;
          return {
            ...current,
            data: mergeOrderList(current.data, order),
            pagination: {
              ...current.pagination,
              total: current.pagination.total + 1,
            },
          };
        }
      );
      queryClient.invalidateQueries({ queryKey: ["order-stats", storeId] });
    };

    const handleOrderUpdated = (order: Order) => {
      if (order.store_id !== storeId) return;

      const cached = queryClient.getQueryData<{
        data: Order[];
      }>(queryKey);
      const previous = cached?.data.find((o) => o.id === order.id);

      notifyOrderUpdatedRef.current(order, previous?.status);

      queryClient.setQueryData(
        queryKey,
        (
          current:
            | {
                success: boolean;
                data: Order[];
                pagination: {
                  page: number;
                  limit: number;
                  total: number;
                  totalPages: number;
                };
              }
            | undefined
        ) => {
          if (!current) return current;
          return {
            ...current,
            data: mergeOrderList(current.data, order),
          };
        }
      );
      queryClient.invalidateQueries({ queryKey: ["order", order.id] });
      queryClient.invalidateQueries({ queryKey: ["order-stats", storeId] });
    };

    const onConnect = () => {
      socket.emit("store:join", { storeId });
    };

    const onReconnect = () => {
      queryClient.invalidateQueries({ queryKey: ["orders", storeId] });
      queryClient.invalidateQueries({ queryKey: ["order-stats", storeId] });
    };

    socket.on("connect", onConnect);
    socket.io.on("reconnect", onReconnect);

    socket.on("order:created", handleOrderCreated);
    socket.on("order:status_updated", handleOrderUpdated);

    return () => {
      socket.emit("store:leave", { storeId });
      socket.off("connect", onConnect);
      socket.off("order:created", handleOrderCreated);
      socket.off("order:status_updated", handleOrderUpdated);
      socket.io.off("reconnect", onReconnect);
      socket.disconnect();
    };
  }, [limit, page, queryClient, search, status, storeId]);
}
