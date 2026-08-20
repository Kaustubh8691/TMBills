import { z } from "zod";

export const CreateOrderRequest = z.object({
  store_id: z.string().min(1, "store_id is required"),
  items: z
    .array(
      z.object({
        item_id: z.string().min(1, "item_id is required"),
        qty: z.number().int().positive("qty must be a positive integer"),
      })
    )
    .min(1, "items must contain at least one item"),
  // Optional display hint only. Backend always recalculates from the catalog.
  total_amount: z.number().nonnegative().optional(),
});

export const UpdateOrderStatusRequest = z.object({
  status: z.enum(["PLACED", "PREPARING", "COMPLETED"]),
});

export const GetOrdersQuery = z.object({
  store_id: z.string().optional(),
  status: z.enum(["PLACED", "PREPARING", "COMPLETED"]).optional(),
  search: z.string().optional(),
  page: z.coerce.number().int().min(1, "page must be >= 1").default(1),
  limit: z
    .coerce.number()
    .int()
    .min(1, "limit must be >= 1")
    .max(100, "limit must be <= 100")
    .default(20),
});

export const GetOrderStatsQuery = z.object({
  store_id: z.string().optional(),
});

export type CreateOrderRequestType = z.infer<typeof CreateOrderRequest>;
export type UpdateOrderStatusRequestType = z.infer<
  typeof UpdateOrderStatusRequest
>;
export type GetOrdersQueryType = z.infer<typeof GetOrdersQuery>;
export type GetOrderStatsQueryType = z.infer<typeof GetOrderStatsQuery>;

