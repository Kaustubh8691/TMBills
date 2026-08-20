"use client";

import { useQuery } from "@tanstack/react-query";
import { getProducts, getStores } from "@/services/catalog";

export function useCatalog() {
  const storesQuery = useQuery({
    queryKey: ["catalog", "stores"],
    queryFn: getStores,
  });

  const productsQuery = useQuery({
    queryKey: ["catalog", "products"],
    queryFn: getProducts,
  });

  return {
    stores: storesQuery.data ?? [],
    products: productsQuery.data ?? [],
    isLoading: storesQuery.isLoading || productsQuery.isLoading,
    isError: storesQuery.isError || productsQuery.isError,
  };
}
