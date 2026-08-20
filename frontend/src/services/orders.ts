import { apiRequest } from "./api";
import {
  Order,
  OrderStats,
  OrderStatus,
  PaginatedOrdersResponse,
} from "@/types/order";

export type CreateOrderInput = {
  store_id: string;
  items: Array<{ item_id: string; qty: number }>;
};

export type GetOrdersParams = {
  storeId?: string;
  status?: OrderStatus;
  search?: string;
  page: number;
  limit: number;
};

export async function createOrder(input: CreateOrderInput): Promise<Order> {
  const response = await apiRequest<{ success: true; data: Order }>("/orders", {
    method: "POST",
    data: input,
    headers: {
      "Idempotency-Key": crypto.randomUUID(),
    },
  });
  return response.data;
}

export async function getOrders(
  params: GetOrdersParams
): Promise<PaginatedOrdersResponse> {
  const search = new URLSearchParams({
    page: String(params.page),
    limit: String(params.limit),
  });
  if (params.storeId) search.set("store_id", params.storeId);
  if (params.status) search.set("status", params.status);
  if (params.search) search.set("search", params.search);

  return apiRequest<PaginatedOrdersResponse>(`/orders?${search.toString()}`);
}

export async function getOrderById(orderId: string): Promise<Order> {
  const response = await apiRequest<{ success: true; data: Order }>(
    `/orders/${orderId}`
  );
  return response.data;
}

export async function getOrderStats(storeId?: string): Promise<OrderStats> {
  const query = storeId ? `?store_id=${encodeURIComponent(storeId)}` : "";
  const response = await apiRequest<{ success: true; data: OrderStats }>(
    `/orders/stats${query}`
  );
  return response.data;
}

export async function updateOrderStatus(params: {
  orderId: string;
  status: OrderStatus;
}): Promise<Order> {
  const response = await apiRequest<{ success: true; data: Order }>(
    `/orders/${params.orderId}/status`,
    {
      method: "PATCH",
      data: { status: params.status },
    }
  );
  return response.data;
}
