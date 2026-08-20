"use client";

import { useQuery } from "@tanstack/react-query";
import {
  getOrdersPerDay,
  getRevenuePerStore,
  getTopItems,
} from "@/services/analytics";

export function useAnalytics() {
  const ordersPerDay = useQuery({
    queryKey: ["analytics", "orders-per-day"],
    queryFn: getOrdersPerDay,
  });

  const revenuePerStore = useQuery({
    queryKey: ["analytics", "revenue-per-store"],
    queryFn: getRevenuePerStore,
  });

  const topItems = useQuery({
    queryKey: ["analytics", "top-items"],
    queryFn: getTopItems,
  });

  return { ordersPerDay, revenuePerStore, topItems };
}
