export type OrderStatus = "PLACED" | "PREPARING" | "COMPLETED";

export type OrderItem = {
  item_id: string;
  name?: string;
  unit_price?: number;
  qty: number;
  line_total?: number;
};

export type Order = {
  id: string;
  store_id: string;
  items: OrderItem[];
  total_amount: number;
  status: OrderStatus;
  created_at: string;
  updated_at: string;
};

export type PaginatedOrdersResponse = {
  success: boolean;
  data: Order[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

export type OrderStats = {
  total: number;
  placed: number;
  preparing: number;
  completed: number;
};
