"use client";

import { useQuery } from "@tanstack/react-query";
import { getOrders, GetOrdersParams } from "@/services/orders";

export function useOrders(params: GetOrdersParams) {
  return useQuery({
    queryKey: [
      "orders",
      params.storeId ?? "all",
      params.status ?? "all",
      params.search ?? "",
      params.page,
      params.limit,
    ],
    queryFn: () => getOrders(params),
  });
}
