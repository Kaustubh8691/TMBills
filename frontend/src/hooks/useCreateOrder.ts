"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createOrder, CreateOrderInput } from "@/services/orders";

export function useCreateOrder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateOrderInput) => createOrder(payload),
    onSuccess: (order) => {
      queryClient.invalidateQueries({ queryKey: ["orders", order.store_id] });
      queryClient.invalidateQueries({ queryKey: ["order-stats"] });
      queryClient.invalidateQueries({ queryKey: ["analytics"] });
    },
  });
}

