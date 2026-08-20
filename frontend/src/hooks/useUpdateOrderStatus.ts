"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { OrderStatus } from "@/types/order";
import { updateOrderStatus } from "@/services/orders";

export function useUpdateOrderStatus(storeId?: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (params: { orderId: string; status: OrderStatus }) =>
      updateOrderStatus(params),
    onSuccess: (updated) => {
      if (storeId) {
        queryClient.invalidateQueries({ queryKey: ["orders", storeId] });
      } else {
        queryClient.invalidateQueries({ queryKey: ["orders"] });
      }
      queryClient.invalidateQueries({ queryKey: ["order", updated.id] });
      queryClient.invalidateQueries({ queryKey: ["order-stats"] });
      queryClient.invalidateQueries({ queryKey: ["analytics"] });
    },
  });
}

