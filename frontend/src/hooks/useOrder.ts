"use client";

import { useQuery } from "@tanstack/react-query";
import { getOrderById } from "@/services/orders";

export function useOrder(orderId: string) {
  return useQuery({
    queryKey: ["order", orderId],
    queryFn: () => getOrderById(orderId),
    enabled: Boolean(orderId),
  });
}
