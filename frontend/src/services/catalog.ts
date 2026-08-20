import { apiRequest } from "./api";
import { Product, Store } from "@/types/catalog";

export async function getStores(): Promise<Store[]> {
  const res = await apiRequest<{ success: true; data: Store[] }>(
    "/catalog/stores"
  );
  return res.data;
}

export async function getProducts(): Promise<Product[]> {
  const res = await apiRequest<{ success: true; data: Product[] }>(
    "/catalog/products"
  );
  return res.data;
}
