"use client";

import { useQuery } from "@tanstack/react-query";
import { getOrderStats } from "@/services/orders";

export function useOrderStats(storeId?: string) {
  return useQuery({
    queryKey: ["order-stats", storeId ?? "all"],
    queryFn: () => getOrderStats(storeId),
  });
}
