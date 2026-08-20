import { apiRequest } from "./api";
import {
  OrdersPerDay,
  RevenuePerStore,
  TopItem,
} from "@/types/analytics";

export async function getOrdersPerDay(): Promise<OrdersPerDay[]> {
  const res = await apiRequest<{ success: true; data: OrdersPerDay[] }>(
    "/analytics/orders-per-day"
  );
  return res.data;
}

export async function getRevenuePerStore(): Promise<RevenuePerStore[]> {
  const res = await apiRequest<{ success: true; data: RevenuePerStore[] }>(
    "/analytics/revenue-per-store"
  );
  return res.data;
}

export async function getTopItems(): Promise<TopItem[]> {
  const res = await apiRequest<{ success: true; data: TopItem[] }>(
    "/analytics/top-items"
  );
  return res.data;
}
